import logging
from datetime import datetime, timedelta
from uuid import UUID, uuid4

from sqlalchemy.orm import Session, joinedload
from fastapi import HTTPException, status

from app.config import get_settings
from app.core.security import (
    verify_password,
    hash_password,
    create_access_token,
    create_refresh_token,
    decode_token,
)
from app.models.user import User
from app.models.organization import Organization
from app.models.role import Role
from app.models.session import Session as SessionModel

logger = logging.getLogger(__name__)
settings = get_settings()


def _user_to_out(user: User) -> dict:
    org = user.organization
    role = user.role
    return {
        "id": str(user.id),
        "email": user.email,
        "firstName": user.first_name,
        "lastName": user.last_name,
        "organization": {"id": str(org.id), "name": org.name, "isActive": org.is_active} if org else None,
        "role": {"id": str(role.id), "name": role.name, "description": role.description} if role else None,
        "emailVerified": user.email_verified,
        "lastLoginAt": user.last_login_at.isoformat() if user.last_login_at else None,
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
    if user.locked_until and user.locked_until > datetime.utcnow():
        raise HTTPException(
            status_code=status.HTTP_423_LOCKED,
            detail="Account temporarily locked due to failed login attempts",
        )
    if not user.email_verified:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Please verify your email address before logging in",
        )
    if not verify_password(password, user.password_hash):
        user.failed_login_attempts = (user.failed_login_attempts or 0) + 1
        if user.failed_login_attempts >= 5:
            user.locked_until = datetime.utcnow() + timedelta(minutes=30)
        db.commit()
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid credentials")

    user.failed_login_attempts = 0
    user.locked_until = None
    user.last_login_at = datetime.utcnow()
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
        expires_at=datetime.utcnow() + expires_delta,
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
    session.last_used_at = datetime.utcnow()
    db.commit()

    return {
        "user": _user_to_out(user),
        "tokens": {
            "accessToken": access_token,
            "refreshToken": new_refresh,
            "expiresIn": settings.jwt_access_expiry,
        },
    }


def logout(db: Session, refresh_token_str: str) -> dict:
    session = db.query(SessionModel).filter(SessionModel.refresh_token == refresh_token_str).first()
    if session:
        session.is_active = False
        db.commit()
    return {"message": "Logged out successfully"}
