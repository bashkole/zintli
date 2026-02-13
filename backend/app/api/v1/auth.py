from fastapi import APIRouter, Depends, Query, Request
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.core.deps import get_current_user, CurrentUser
from app.models.user import User
from app.services.auth_service import (
    login as do_login,
    refresh_token as do_refresh,
    logout as do_logout,
    request_password_reset as do_request_password_reset,
    reset_password as do_reset_password,
    verify_email as do_verify_email,
    check_organization_name_available as do_check_organization_name_available,
    signup as do_signup,
    _user_to_out,
)
from app.schemas.auth import (
    LoginRequest,
    RefreshRequest,
    LogoutRequest,
    RequestPasswordResetRequest,
    ResetPasswordRequest,
    VerifyEmailRequest,
    SignupRequest,
)

router = APIRouter(prefix="/auth", tags=["auth"])


@router.get("/organization-name-available")
def organization_name_available(
    name: str = Query("", description="Organization name to check"),
):
    """Check if an organization name is available (public, no auth). Returns { available: true|false }."""
    try:
        db = next(get_db())
        try:
            return do_check_organization_name_available(db, name)
        finally:
            db.close()
    except Exception:
        # Never fail the request: return available=True so user can try signup (server will reject if taken)
        return {"available": True}


@router.post("/signup")
def signup(
    body: SignupRequest,
    db: Session = Depends(get_db),
):
    """Register new organization and admin user (public). Server generates password. Returns user, generatedPassword, requiresEmailVerification."""
    return do_signup(
        db,
        organization_name=body.organizationName,
        email=body.email,
        first_name=body.firstName,
        last_name=body.lastName,
    )


def _client_ip(request: Request) -> str:
    forwarded = request.headers.get("x-forwarded-for")
    if forwarded:
        return forwarded.split(",")[0].strip()
    return request.client.host if request.client else ""


@router.post("/login")
def login(
    body: LoginRequest,
    request: Request,
    db: Session = Depends(get_db),
):
    data = do_login(
        db,
        email=body.email,
        password=body.password,
        ip_address=_client_ip(request),
        user_agent=request.headers.get("user-agent", ""),
    )
    return data


@router.post("/refresh")
def refresh(
    body: RefreshRequest,
    db: Session = Depends(get_db),
):
    return do_refresh(db, body.refreshToken)


@router.post("/logout")
def logout(
    body: LogoutRequest,
    db: Session = Depends(get_db),
):
    return do_logout(db, body.refreshToken or "")


@router.get("/me")
def me(current_user: CurrentUser):
    """Return current user (requires Bearer token)."""
    return _user_to_out(current_user)


@router.post("/request-password-reset")
def request_password_reset(
    body: RequestPasswordResetRequest,
    db: Session = Depends(get_db),
):
    """Request password reset email (no auth required). Always returns success to avoid email enumeration."""
    return do_request_password_reset(db, body.email)


@router.post("/reset-password")
def reset_password(
    body: ResetPasswordRequest,
    db: Session = Depends(get_db),
):
    """Reset password using token from email (no auth required)."""
    return do_reset_password(db, body.token, body.password)


@router.post("/verify-email")
def verify_email(
    body: VerifyEmailRequest,
    db: Session = Depends(get_db),
):
    """Verify email address using token from verification email (no auth required)."""
    return do_verify_email(db, body.token)
