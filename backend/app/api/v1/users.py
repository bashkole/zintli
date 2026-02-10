import logging
import secrets
from uuid import UUID

from fastapi import APIRouter, Depends, Query, HTTPException, status
from sqlalchemy import or_
from sqlalchemy.orm import Session

from app.core.deps import CurrentUser, DbSession
from app.services import user_service
from app.schemas.user import UserCreate, UserUpdate
from app.models.role import Role

router = APIRouter(prefix="/users", tags=["users"])
logger = logging.getLogger(__name__)


@router.get("")
def list_users(
    db: DbSession,
    current_user: CurrentUser,
    search: str | None = Query(None),
    role: str | None = Query(None, description="Filter by role name"),
    includeInactive: bool = Query(False),
    page: int = Query(1, ge=1),
    limit: int = Query(25, ge=1, le=100),
):
    return user_service.list_users(
        db,
        organization_id=current_user.organization_id,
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
    try:
        return user_service.list_locations(db, current_user.organization_id)
    except HTTPException:
        raise
    except Exception as e:
        logger.exception("list_locations failed: %s", e)
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail="Failed to load locations")


@router.get("/{user_id}")
def get_user(
    user_id: UUID,
    db: DbSession,
    current_user: CurrentUser,
):
    try:
        return user_service.get_user(db, user_id, current_user.organization_id)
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
                Role.organization_id == org_id,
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
    return user_service.update_user(
        db,
        user_id=user_id,
        organization_id=current_user.organization_id,
        assigned_by=current_user.id,
        first_name=body.first_name,
        last_name=body.last_name,
        phone=body.phone,
        is_active=body.is_active,
        role_id=body.role_id,
        location_ids=body.location_ids,
    )


@router.delete("/{user_id}")
def delete_user(
    user_id: UUID,
    db: DbSession,
    current_user: CurrentUser,
):
    user_service.delete_user(db, user_id=user_id, organization_id=current_user.organization_id)
    return {"ok": True}
