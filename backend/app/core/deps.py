from typing import Annotated
from uuid import UUID

from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials, APIKeyHeader
from sqlalchemy.orm import Session, joinedload

from app.db.session import get_db
from app.core.security import decode_token
from app.models.user import User
from app.models.user import UserOrganization

security = HTTPBearer(auto_error=False)


def get_db_session():
    yield from get_db()


def get_current_user(
    db: Annotated[Session, Depends(get_db_session)],
    credentials: Annotated[HTTPAuthorizationCredentials | None, Depends(security)],
) -> User:
    if not credentials:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Not authenticated",
            headers={"WWW-Authenticate": "Bearer"},
        )
    try:
        payload = decode_token(credentials.credentials)
        if not payload or payload.get("type") != "access":
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid or expired token",
                headers={"WWW-Authenticate": "Bearer"},
            )
        user_id = payload.get("sub")
        if not user_id:
            raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid token")
        try:
            uid = UUID(user_id)
        except ValueError:
            raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid token")
        user = (
            db.query(User)
            .options(
                joinedload(User.organization),
                joinedload(User.role),
                joinedload(User.user_organizations).joinedload(UserOrganization.organization),
                joinedload(User.user_organizations).joinedload(UserOrganization.role),
            )
            .filter(User.id == uid)
            .first()
        )
        if not user:
            raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="User not found")
        if not user.is_active:
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Account deactivated")

        # Multi-tenant fallback: if legacy users.organization_id is null,
        # resolve from active user_organizations to avoid downstream None org context.
        if user.organization_id is None:
            active_user_org = next(
                (
                    uo for uo in (user.user_organizations or [])
                    if getattr(uo, "is_active", False)
                    and getattr(uo, "organization_id", None) is not None
                ),
                None,
            )
            if active_user_org is not None:
                user.organization_id = active_user_org.organization_id

        return user
    except HTTPException:
        raise
    except Exception:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Authentication failed",
        )


# Type alias for dependency injection
CurrentUser = Annotated[User, Depends(get_current_user)]
DbSession = Annotated[Session, Depends(get_db_session)]
