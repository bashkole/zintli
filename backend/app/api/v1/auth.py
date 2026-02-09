from fastapi import APIRouter, Depends, Request
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.core.deps import get_current_user, CurrentUser
from app.models.user import User
from app.services.auth_service import (
    login as do_login,
    refresh_token as do_refresh,
    logout as do_logout,
    _user_to_out,
)
from app.schemas.auth import LoginRequest, RefreshRequest, LogoutRequest

router = APIRouter(prefix="/auth", tags=["auth"])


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
    return do_logout(db, body.refreshToken)


@router.get("/me")
def me(current_user: CurrentUser):
    """Return current user (requires Bearer token)."""
    return _user_to_out(current_user)
