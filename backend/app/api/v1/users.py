import logging
import secrets
from uuid import UUID

from fastapi import APIRouter, Depends, Query, HTTPException, status
from sqlalchemy import or_
from sqlalchemy.orm import Session

from app.core.deps import CurrentUser, DbSession
from app.db.utils import org_id_eq
from app.services import user_service, location_service
from app.schemas.user import UserCreate, UserUpdate
from app.models.role import Role
from app.config import get_settings

router = APIRouter(prefix="/users", tags=["users"])
logger = logging.getLogger(__name__)


def _is_super_user(user) -> bool:
    if not user or not user.email:
        return False
    return user.email.lower().strip() == get_settings().super_user_email.lower().strip()


@router.get("")
def list_users(
    db: DbSession,
    current_user: CurrentUser,
    search: str | None = Query(None),
    role: str | None = Query(None, description="Filter by role name"),
    includeInactive: bool = Query(False),
    organizationId: UUID | None = Query(None, description="Organization ID (super user only)"),
    page: int = Query(1, ge=1),
    limit: int = Query(25, ge=1, le=100),
):
    # Super users can see all users (org_id=None) or filter by org; regular users see only their org
    org_id = current_user.organization_id
    if _is_super_user(current_user):
        org_id = organizationId if organizationId is not None else None
    elif organizationId is not None:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Super user access required to filter by organization")

    return user_service.list_users(
        db,
        organization_id=org_id,
        search=search,
        role_name=role,
        include_inactive=includeInactive,
        page=page,
        limit=limit,
    )


@router.get("/roles")
def list_roles(db: DbSession, current_user: CurrentUser):
    return user_service.list_roles(db, current_user.organization_id)


@router.get("/locations")
def list_locations(db: DbSession, current_user: CurrentUser):
    return location_service.list_locations(db, current_user.organization_id, include_inactive=False)


@router.get("/{user_id}")
def get_user(
    user_id: UUID,
    db: DbSession,
    current_user: CurrentUser,
):
    org_id = None if _is_super_user(current_user) else current_user.organization_id
    try:
        return user_service.get_user(db, user_id, org_id)
    except HTTPException:
        raise
    except Exception as e:
        logger.exception("get_user failed for %s: %s", user_id, e)
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail="Failed to load user")


@router.post("")
def create_user(
    body: UserCreate,
    db: DbSession,
    current_user: CurrentUser,
):
    org_id = current_user.organization_id
    role_id = body.role_id
    if role_id is None and body.role_name:
        role = db.query(Role).filter(
            or_(
                org_id_eq(Role.organization_id, org_id),
                Role.organization_id.is_(None),
            ),
            Role.name == body.role_name.strip(),
        ).first()
        if not role:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=f"Role '{body.role_name}' not found")
        role_id = role.id
    if role_id is None:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="role_id or role_name required")
    password = body.password
    generated_password = None
    if not password or len(password) < 8:
        password = secrets.token_urlsafe(12)
        generated_password = password
    out = user_service.create_user(
        db,
        email=body.email,
        password=password,
        first_name=body.first_name,
        last_name=body.last_name,
        organization_id=org_id,
        role_id=role_id,
        assigned_by=current_user.id,
        location_ids=body.location_ids or None,
        phone=body.phone,
    )
    if generated_password:
        out["temporaryPassword"] = generated_password
    return out


@router.put("/{user_id}")
def update_user(
    user_id: UUID,
    body: UserUpdate,
    db: DbSession,
    current_user: CurrentUser,
):
    org_id = None if _is_super_user(current_user) else current_user.organization_id
    new_org_id = body.organization_id if _is_super_user(current_user) else None
    return user_service.update_user(
        db,
        user_id=user_id,
        organization_id=org_id,
        assigned_by=current_user.id,
        first_name=body.first_name,
        last_name=body.last_name,
        phone=body.phone,
        is_active=body.is_active,
        role_id=body.role_id,
        organization_id_new=new_org_id,
        location_ids=body.location_ids,
    )


@router.delete("/{user_id}")
def delete_user(
    user_id: UUID,
    db: DbSession,
    current_user: CurrentUser,
):
    org_id = None if _is_super_user(current_user) else current_user.organization_id
    user_service.delete_user(db, user_id=user_id, organization_id=org_id)
    return {"ok": True}
