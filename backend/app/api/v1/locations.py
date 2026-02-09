from uuid import UUID

from fastapi import APIRouter, Depends, Query

from app.core.deps import CurrentUser, DbSession
from app.services import location_service
from app.schemas.location import LocationCreate, LocationUpdate

router = APIRouter(prefix="/locations", tags=["locations"])


@router.get("")
def list_locations(
    db: DbSession,
    current_user: CurrentUser,
    includeInactive: bool = Query(False),
):
    return location_service.list_locations(
        db, current_user.organization_id, include_inactive=includeInactive
    )


@router.get("/{location_id}")
def get_location(
    location_id: UUID,
    db: DbSession,
    current_user: CurrentUser,
):
    return location_service.get_location(db, location_id, current_user.organization_id)


@router.post("")
def create_location(
    body: LocationCreate,
    db: DbSession,
    current_user: CurrentUser,
):
    return location_service.create_location(
        db,
        organization_id=current_user.organization_id,
        created_by=current_user.id,
        name=body.name,
        address=body.address,
    )


@router.put("/{location_id}")
def update_location(
    location_id: UUID,
    body: LocationUpdate,
    db: DbSession,
    current_user: CurrentUser,
):
    return location_service.update_location(
        db,
        location_id,
        current_user.organization_id,
        name=body.name,
        address=body.address,
        is_active=body.isActive,
    )


@router.delete("/{location_id}")
def delete_location(
    location_id: UUID,
    db: DbSession,
    current_user: CurrentUser,
):
    location_service.delete_location(db, location_id, current_user.organization_id)
    return {"ok": True}
