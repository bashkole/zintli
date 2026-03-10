import logging
import secrets
from datetime import datetime, timedelta, timezone
from uuid import UUID, uuid4

from sqlalchemy.orm import Session, joinedload
from sqlalchemy import func
from fastapi import HTTPException, status

from app.config import get_settings
from app.core.security import (
    verify_password,
    hash_password,
    create_access_token,
    create_refresh_token,
    decode_token,
    generate_secure_password,
)
from app.models.user import User
from app.models.organization import Organization
from app.models.role import Role
from app.models.session import Session as SessionModel
from app.models.password_reset_token import PasswordResetToken
from app.models.email_verification_token import EmailVerificationToken
from app.services.email_service import send_email

logger = logging.getLogger(__name__)
settings = get_settings()

# Minimum minutes between resending verification emails to same user
RESEND_VERIFICATION_MINUTES = 5


def _send_verification_email(db: Session, user: User, force: bool = False) -> bool:
    """Create verification token and send email. Returns True if email was sent.
    If force=False, skips send when last token was created within RESEND_VERIFICATION_MINUTES."""
    if not force:
        recent = (
            db.query(EmailVerificationToken)
            .filter(
                EmailVerificationToken.user_id == user.id,
                EmailVerificationToken.used_at.is_(None),
                EmailVerificationToken.expires_at > datetime.now(timezone.utc),
                EmailVerificationToken.created_at
                > datetime.now(timezone.utc) - timedelta(minutes=settings.email_verification_resend_minutes),
            )
            .first()
        )
        if recent:
            logger.info("Skipping verification email resend - recently sent for user %s", user.email)
            return False

    db.query(EmailVerificationToken).filter(
        EmailVerificationToken.user_id == user.id,
        EmailVerificationToken.used_at.is_(None),
    ).update({EmailVerificationToken.used_at: datetime.now(timezone.utc)}, synchronize_session=False)

    token = secrets.token_urlsafe(48)
    expiry_seconds = settings.email_verification_token_expiry
    expires_at = datetime.now(timezone.utc) + timedelta(seconds=expiry_seconds)

    evt = EmailVerificationToken(
        id=uuid4(),
        user_id=user.id,
        token=token,
        expires_at=expires_at,
    )
    db.add(evt)
    db.commit()

    verify_url = f"{settings.verify_email_url}?token={token}"
    hours = expiry_seconds // 3600
    display_name = f"{user.first_name or ''} {user.last_name or ''}".strip() or user.email

    subject = "Verify your Zintli email address"
    body_text = (
        f"Hi {display_name},\n\n"
        f"Please verify your email address by clicking the link below.\n\n"
        f"{verify_url}\n\n"
        f"This link will expire in {hours} hours. If you did not create an account, you can ignore this email.\n\n"
        "— Zintli Support"
    )

    try:
        ok = send_email(user.email, subject, body_text)
        if ok:
            logger.info("Verification email sent to %s", user.email)
        return ok
    except Exception as exc:
        logger.warning("Failed to send verification email to %s: %s", user.email, exc)
        return False


def send_verification_email(db: Session, user: User) -> bool:
    """Send verification email to user (e.g. on signup). Always sends (force=True)."""
    return _send_verification_email(db, user, force=True)


def verify_email(db: Session, token: str) -> dict:
    """Verify email using token. Marks user as verified and token as used."""
    token_clean = (token or "").strip()
    if not token_clean:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Token is required")

    evt = db.query(EmailVerificationToken).filter(EmailVerificationToken.token == token_clean).first()
    if not evt:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid or expired token")

    now_utc = datetime.now(timezone.utc)
    expires_at = evt.expires_at
    if expires_at is not None and expires_at.tzinfo is None:
        expires_at = expires_at.replace(tzinfo=timezone.utc)
    if evt.used_at or (expires_at is not None and expires_at < now_utc):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid or expired token")

    user = db.query(User).filter(User.id == evt.user_id).first()
    if not user or not user.is_active:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid or expired token")

    user.email_verified = True
    evt.used_at = datetime.now(timezone.utc)
    db.commit()

    return {"success": True, "message": "Email verified successfully."}


# Default permissions for new organization admin (signup)
DEFAULT_ORG_ADMIN_PERMISSIONS = [
    {"resource": "users", "actions": ["read", "create", "update", "delete"]},
    {"resource": "organizations", "actions": ["read", "create", "update", "delete"]},
    {"resource": "locations", "actions": ["read", "create", "update", "delete"]},
    {"resource": "recipes", "actions": ["read", "create", "update", "delete"]},
    {"resource": "roles", "actions": ["read", "create", "update", "delete"]},
    {"resource": "audit_logs", "actions": ["read"]},
    {"resource": "sessions", "actions": ["read", "delete"]},
]


def check_organization_name_available(db: Session, name: str) -> dict:
    """Return { available: True } if name is not taken (case-insensitive), else { available: False }."""
    trimmed = (name or "").strip()
    if not trimmed:
        return {"available": False}
    try:
        # Use ilike for case-insensitive match (works on PostgreSQL and SQLite)
        existing = (
            db.query(Organization)
            .filter(Organization.name.ilike(trimmed))
            .first()
        )
        return {"available": not existing}
    except Exception as e:
        logger.warning("check_organization_name_available failed: %s", e)
        # On DB error, return available: False so client can still try signup (server will reject if taken)
        return {"available": False}


def signup(
    db: Session,
    organization_name: str,
    email: str,
    first_name: str | None = None,
    last_name: str | None = None,
) -> dict:
    """Create organization and first admin user. Generates password. Returns user, generatedPassword, requiresEmailVerification."""
    org_name = (organization_name or "").strip()
    email_clean = (email or "").strip().lower()
    if not org_name:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Organization name is required")
    if not email_clean or "@" not in email_clean:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Valid email is required")

    existing_org = (
        db.query(Organization)
        .filter(func.lower(Organization.name) == org_name.lower())
        .first()
    )
    if existing_org:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Organization name is already taken")

    existing_user = db.query(User).filter(User.email == email_clean).first()
    if existing_user:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Email already exists")

    generated_password = generate_secure_password()

    org_id = uuid4()
    org = Organization(
        id=org_id,
        name=org_name,
        is_active=True,
        settings={},
        created_by=None,
    )
    db.add(org)
    db.flush()

    role_id = uuid4()
    role = Role(
        id=role_id,
        name="organization_admin",
        description="Organization administrator",
        permissions=DEFAULT_ORG_ADMIN_PERMISSIONS,
        is_system_role=False,
        organization_id=org_id,
    )
    db.add(role)
    db.flush()

    user = User(
        id=uuid4(),
        email=email_clean,
        password_hash=hash_password(generated_password),
        first_name=(first_name or "").strip() or "Admin",
        last_name=(last_name or "").strip() or "User",
        organization_id=org_id,
        role_id=role_id,
        is_active=True,
        email_verified=False,
    )
    db.add(user)
    db.flush()

    org.created_by = user.id
    db.commit()
    db.refresh(user)
    db.refresh(org)

    user = (
        db.query(User)
        .options(joinedload(User.organization), joinedload(User.role))
        .filter(User.id == user.id)
        .first()
    )
    try:
        send_verification_email(db, user)
    except Exception as exc:
        logger.warning("Failed to send verification email after signup: %s", exc)

    return {
        "user": _user_to_out(user),
        "generatedPassword": generated_password,
        "requiresEmailVerification": True,
    }


def _user_to_out(user: User) -> dict:
    from app.config import get_settings

    org = user.organization
    role = user.role
    settings = get_settings()
    is_super_user = user.email and user.email.lower().strip() == settings.super_user_email.lower().strip()
    return {
        "id": str(user.id),
        "email": user.email,
        "firstName": user.first_name,
        "lastName": user.last_name,
        "organization": {"id": str(org.id), "name": org.name, "isActive": org.is_active} if org else None,
        "role": {"id": str(role.id), "name": role.name, "description": role.description} if role else None,
        "emailVerified": user.email_verified,
        "lastLoginAt": user.last_login_at.isoformat() if user.last_login_at else None,
        "isSuperUser": is_super_user,
    }


def login(db: Session, email: str, password: str, ip_address: str = "", user_agent: str = "") -> dict:
    email_or_username = (email or "").lower().strip()
    # Allow login by email or by username (when input has no @, try as email or email@zintli.app)
    if "@" in email_or_username:
        lookup = email_or_username
        candidates = [lookup]
    else:
        candidates = [email_or_username, f"{email_or_username}@zintli.app"]
    user = (
        db.query(User)
        .options(joinedload(User.organization), joinedload(User.role))
        .filter(User.email.in_(candidates))
        .first()
    )
    if not user:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid credentials")
    if not user.is_active:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Account deactivated")
    now_utc = datetime.now(timezone.utc)
    locked_until = user.locked_until
    if locked_until is not None and locked_until.tzinfo is None:
        locked_until = locked_until.replace(tzinfo=timezone.utc)
    if locked_until and locked_until > now_utc:
        raise HTTPException(
            status_code=status.HTTP_423_LOCKED,
            detail="Account temporarily locked due to failed login attempts",
        )
    if not user.email_verified:
        if not verify_password(password, user.password_hash):
            user.failed_login_attempts = (user.failed_login_attempts or 0) + 1
            if user.failed_login_attempts >= 5:
                user.locked_until = datetime.now(timezone.utc) + timedelta(minutes=30)
            db.commit()
            raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid credentials")
        sent = _send_verification_email(db, user, force=False)
        msg = "Please verify your email address before logging in. "
        msg += "We've sent a new verification link to your inbox." if sent else "Please check your email for the verification link."
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=msg)
    if not verify_password(password, user.password_hash):
        user.failed_login_attempts = (user.failed_login_attempts or 0) + 1
        if user.failed_login_attempts >= 5:
            user.locked_until = datetime.now(timezone.utc) + timedelta(minutes=30)
        db.commit()
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid credentials")

    user.failed_login_attempts = 0
    user.locked_until = None
    user.last_login_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(user)

    access_token = create_access_token(
        str(user.id),
        extra={"email": user.email, "role": user.role.name if user.role else ""},
    )
    refresh_token = create_refresh_token(str(user.id))
    expires_delta = timedelta(seconds=86400 * 180)  # 180d in seconds for session storage
    session = SessionModel(
        id=uuid4(),
        user_id=user.id,
        refresh_token=refresh_token,
        access_token=access_token,
        expires_at=datetime.now(timezone.utc) + expires_delta,
        device_info=user_agent,
        ip_address=ip_address or "0.0.0.0",
        is_active=True,
    )
    db.add(session)
    db.commit()

    return {
        "user": _user_to_out(user),
        "tokens": {
            "accessToken": access_token,
            "refreshToken": refresh_token,
            "expiresIn": settings.jwt_access_expiry,
        },
    }


def refresh_token(db: Session, refresh_token_str: str) -> dict:
    payload = decode_token(refresh_token_str)
    if not payload or payload.get("type") != "refresh":
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid refresh token")
    user_id = payload.get("sub")
    if not user_id:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid refresh token")

    session = db.query(SessionModel).filter(SessionModel.refresh_token == refresh_token_str).first()
    if not session or str(session.user_id) != user_id or not session.is_active:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid refresh token")

    user = (
        db.query(User)
        .options(joinedload(User.organization), joinedload(User.role))
        .filter(User.id == session.user_id)
        .first()
    )
    if not user or not user.is_active:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="User not found or inactive")

    access_token = create_access_token(
        str(user.id),
        extra={"email": user.email, "role": user.role.name if user.role else ""},
    )
    new_refresh = create_refresh_token(str(user.id))
    session.refresh_token = new_refresh
    session.access_token = access_token
    session.last_used_at = datetime.now(timezone.utc)
    db.commit()

    return {
        "user": _user_to_out(user),
        "tokens": {
            "accessToken": access_token,
            "refreshToken": new_refresh,
            "expiresIn": settings.jwt_access_expiry,
        },
    }


def logout(db: Session, refresh_token_str: str | None) -> dict:
    if not refresh_token_str:
        return {"message": "Logged out successfully"}
    session = db.query(SessionModel).filter(SessionModel.refresh_token == refresh_token_str).first()
    if session:
        session.is_active = False
        db.commit()
    return {"message": "Logged out successfully"}


def request_password_reset(db: Session, email: str) -> dict:
    """Request password reset: invalidate old tokens, create new one, send email. Always returns success message."""
    email_clean = (email or "").strip().lower()
    if not email_clean:
        return {"success": True, "message": "If the email exists in our system, a password reset link has been sent."}

    user = db.query(User).filter(User.email == email_clean).first()
    if user:
        # Invalidate existing unused tokens for this user
        db.query(PasswordResetToken).filter(
            PasswordResetToken.user_id == user.id,
            PasswordResetToken.used_at.is_(None),
        ).update({PasswordResetToken.used_at: datetime.now(timezone.utc)}, synchronize_session=False)

        token = secrets.token_urlsafe(48)
        expiry_seconds = settings.password_reset_token_expiry
        expires_at = datetime.now(timezone.utc) + timedelta(seconds=expiry_seconds)

        reset_token = PasswordResetToken(
            id=uuid4(),
            user_id=user.id,
            token=token,
            expires_at=expires_at,
        )
        db.add(reset_token)
        db.commit()

        reset_url = f"{settings.password_reset_url}?token={token}"
        minutes = expiry_seconds // 60
        display_name = f"{user.first_name or ''} {user.last_name or ''}".strip() or user.email

        subject = "Reset your Zintli password"
        body_text = (
            f"Hi {display_name},\n\n"
            f"We received a request to reset your password. Use the link below to choose a new password. "
            f"This link will expire in {minutes} minutes.\n\n"
            f"{reset_url}\n\n"
            f"If you did not request a password reset, you can ignore this email.\n\n"
            "— Zintli Support"
        )

        try:
            send_email(user.email, subject, body_text)
        except Exception as exc:
            logger.warning("Failed to send password reset email: %s", exc)

    return {"success": True, "message": "If the email exists in our system, a password reset link has been sent."}


def reset_password(db: Session, token: str, new_password: str) -> dict:
    """Reset password using token. Validates token and updates user password."""
    token_clean = (token or "").strip()
    if not token_clean or not new_password:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Token and password are required")

    if len(new_password) < settings.password_min_length:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Password must be at least {settings.password_min_length} characters",
        )

    reset_token = (
        db.query(PasswordResetToken).filter(PasswordResetToken.token == token_clean).first()
    )
    if not reset_token:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid or expired token")

    now_utc = datetime.now(timezone.utc)
    expires_at = reset_token.expires_at
    if expires_at is not None and expires_at.tzinfo is None:
        expires_at = expires_at.replace(tzinfo=timezone.utc)
    if reset_token.used_at or (expires_at is not None and expires_at < now_utc):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid or expired token")

    user = db.query(User).filter(User.id == reset_token.user_id).first()
    if not user or not user.is_active:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid or expired token")

    user.password_hash = hash_password(new_password)
    reset_token.used_at = datetime.now(timezone.utc)

    # Invalidate other tokens for this user
    db.query(PasswordResetToken).filter(
        PasswordResetToken.user_id == user.id,
        PasswordResetToken.id != reset_token.id,
    ).update({PasswordResetToken.used_at: datetime.now(timezone.utc)}, synchronize_session=False)

    db.commit()

    return {"success": True, "message": "Password has been reset successfully."}
