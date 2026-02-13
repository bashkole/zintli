from uuid import UUID
from fastapi import APIRouter, Depends, Query, HTTPException, status
from app.config import get_settings
from app.core.deps import CurrentUser, DbSession
from app.services import location_service
from app.schemas.location import LocationCreate, LocationUpdate, LocationUserAssignment

router = APIRouter(prefix="/locations", tags=["locations"])


def _is_super_user(user) -> bool:
    if not user or not user.email:
        return False
    return user.email.lower().strip() == get_settings().super_user_email.lower().strip()


def _resolve_org_id(current_user: CurrentUser, organization_id: UUID | None) -> UUID:
    """Use organization_id when super user and provided; else current user's org."""
    if organization_id and _is_super_user(current_user):
        return organization_id
    return current_user.organization_id


@router.get("")
def list_locations(
    db: DbSession,
    current_user: CurrentUser,
    includeInactive: bool = Query(False),
    organizationId: UUID | None = Query(None, description="Organization ID (super user only)"),
):
    org_id = _resolve_org_id(current_user, organizationId)
    return location_service.list_locations(db, org_id, include_inactive=includeInactive)


@router.get("/{location_id}")
def get_location(
    location_id: UUID,
    db: DbSession,
    current_user: CurrentUser,
):
    if _is_super_user(current_user):
        return location_service.get_location_any_org(db, location_id)
    return location_service.get_location(db, location_id, current_user.organization_id)


@router.post("")
def create_location(
    body: LocationCreate,
    db: DbSession,
    current_user: CurrentUser,
):
    org_id = current_user.organization_id
    if body.organization_id and _is_super_user(current_user):
        org_id = body.organization_id
    return location_service.create_location(
        db,
        organization_id=org_id,
        created_by=current_user.id,
        name=body.name,
        address=body.address,
        user_ids=body.user_ids if _is_super_user(current_user) else [],
    )


@router.put("/{location_id}")
def update_location(
    location_id: UUID,
    body: LocationUpdate,
    db: DbSession,
    current_user: CurrentUser,
):
    if _is_super_user(current_user):
        return location_service.update_location_any_org(
            db, location_id,
            name=body.name, address=body.address, settings=body.settings,
            phone=body.phone, email=body.email, is_active=body.isActive
        )
    return location_service.update_location(
        db,
        location_id,
        current_user.organization_id,
        name=body.name, address=body.address, settings=body.settings,
        phone=body.phone, email=body.email, is_active=body.isActive,
    )


@router.delete("/{location_id}")
def delete_location(
    location_id: UUID,
    db: DbSession,
    current_user: CurrentUser,
):
    if _is_super_user(current_user):
        location_service.delete_location_any_org(db, location_id)
    else:
        location_service.delete_location(db, location_id, current_user.organization_id)
    return {"ok": True}


# =============================================================================
# LOCATION USER MANAGEMENT ENDPOINTS
# =============================================================================

@router.get("/{location_id}/users")
def list_location_users(
    location_id: UUID,
    db: DbSession,
    current_user: CurrentUser,
):
    """
    List all users assigned to a specific location.
    """
    # Check access to location
    if _is_super_user(current_user):
        location_service.get_location_any_org(db, location_id)
    else:
        location_service.get_location(db, location_id, current_user.organization_id)
    
    return location_service.list_location_users(db, location_id)


@router.post("/{location_id}/users/{user_id}")
def assign_user_to_location(
    location_id: UUID,
    user_id: UUID,
    db: DbSession,
    current_user: CurrentUser,
):
    """
    Assign a user to a location.
    """
    # Check access to location
    if _is_super_user(current_user):
        location_service.get_location_any_org(db, location_id)
    else:
        location_service.get_location(db, location_id, current_user.organization_id)
    
    return location_service.assign_user_to_location(
        db, 
        location_id=location_id, 
        user_id=user_id, 
        assigned_by=current_user.id
    )


@router.delete("/{location_id}/users/{user_id}")
def remove_user_from_location(
    location_id: UUID,
    user_id: UUID,
    db: DbSession,
    current_user: CurrentUser,
):
    """
    Remove a user from a location (soft delete by setting is_active=False).
    """
    # Check access to location
    if _is_super_user(current_user):
        location_service.get_location_any_org(db, location_id)
    else:
        location_service.get_location(db, location_id, current_user.organization_id)
    
    location_service.remove_user_from_location(db, location_id=location_id, user_id=user_id)
    return {"ok": True}


@router.get("/{location_id}/suppliers")
def list_location_suppliers(
    location_id: UUID,
    db: DbSession,
    current_user: CurrentUser,
):
    """
    List all suppliers available at a specific location.
    """
    # Check access to location
    if _is_super_user(current_user):
        location_service.get_location_any_org(db, location_id)
    else:
        location_service.get_location(db, location_id, current_user.organization_id)
    
    return location_service.list_location_suppliers(db, location_id)


@router.post("/{location_id}/suppliers/{supplier_id}")
def add_supplier_to_location(
    location_id: UUID,
    supplier_id: UUID,
    db: DbSession,
    current_user: CurrentUser,
):
    """
    Add a supplier to a location (creates a supplier account).
    """
    # Check access to location
    if _is_super_user(current_user):
        location_service.get_location_any_org(db, location_id)
    else:
        location_service.get_location(db, location_id, current_user.organization_id)
    
    return location_service.add_supplier_to_location(
        db,
        location_id=location_id,
        supplier_id=supplier_id,
        created_by=current_user.id
    )


@router.delete("/{location_id}/suppliers/{supplier_id}")
def remove_supplier_from_location(
    location_id: UUID,
    supplier_id: UUID,
    db: DbSession,
    current_user: CurrentUser,
):
    """
    Remove a supplier from a location (deactivates the supplier account).
    """
    # Check access to location
    if _is_super_user(current_user):
        location_service.get_location_any_org(db, location_id)
    else:
        location_service.get_location(db, location_id, current_user.organization_id)
    
    location_service.remove_supplier_from_location(db, location_id=location_id, supplier_id=supplier_id)
    return {"ok": True}
