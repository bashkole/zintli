from uuid import UUID

from fastapi import APIRouter, Depends, Query, HTTPException, status
from app.core.deps import CurrentUser, DbSession
from app.services import supplier_service
from app.schemas.supplier import (
    SupplierCreate,
    SupplierUpdate,
    SupplierAccountCreate,
    SupplierAccountUpdate,
)

router = APIRouter(prefix="/suppliers", tags=["suppliers"])


@router.get("")
def list_suppliers(
    db: DbSession,
    current_user: CurrentUser,
    search: str | None = Query(None),
    includeInactive: bool = Query(False),
    page: int = Query(1, ge=1),
    limit: int = Query(25, ge=1, le=100),
):
    if current_user.organization_id is None:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="User has no organization",
        )
    return supplier_service.list_suppliers(
        db,
        organization_id=current_user.organization_id,
        search=search,
        include_inactive=includeInactive,
        page=page,
        limit=limit,
    )


@router.get("/{supplier_id}")
def get_supplier(
    supplier_id: UUID,
    db: DbSession,
    current_user: CurrentUser,
):
    return supplier_service.get_supplier(db, supplier_id, current_user.organization_id)


@router.post("")
def create_supplier(
    body: SupplierCreate,
    db: DbSession,
    current_user: CurrentUser,
):
    return supplier_service.create_supplier(
        db,
        organization_id=current_user.organization_id,
        name=body.name,
        contact_person=body.contact_person,
        email=body.email,
        phone=body.phone,
        address=body.address,
        notes=body.notes,
        description=body.description,
        is_active=body.is_active,
        opening_hours=body.opening_hours,
        logo_uri=body.logo_uri,
        color=body.color,
    )


@router.put("/{supplier_id}")
def update_supplier(
    supplier_id: UUID,
    body: SupplierUpdate,
    db: DbSession,
    current_user: CurrentUser,
):
    return supplier_service.update_supplier(
        db,
        supplier_id=supplier_id,
        organization_id=current_user.organization_id,
        name=body.name,
        contact_person=body.contact_person,
        email=body.email,
        phone=body.phone,
        address=body.address,
        notes=body.notes,
        description=body.description,
        is_active=body.is_active,
        opening_hours=body.opening_hours,
        logo_uri=body.logo_uri,
        color=body.color,
    )


@router.delete("/{supplier_id}")
def delete_supplier(
    supplier_id: UUID,
    db: DbSession,
    current_user: CurrentUser,
):
    supplier_service.delete_supplier(db, supplier_id, current_user.organization_id)
    return {"message": "Deleted"}


@router.post("/{supplier_id}/accounts")
def add_account(
    supplier_id: UUID,
    body: SupplierAccountCreate,
    db: DbSession,
    current_user: CurrentUser,
):
    return supplier_service.add_supplier_account(
        db,
        supplier_id=supplier_id,
        organization_id=current_user.organization_id,
        location_id=body.location_id,
        account_number=body.account_number,
        credit_terms=body.credit_terms,
        is_active=body.is_active,
    )


@router.put("/{supplier_id}/accounts/{account_id}")
def update_account(
    supplier_id: UUID,
    account_id: UUID,
    body: SupplierAccountUpdate,
    db: DbSession,
    current_user: CurrentUser,
):
    return supplier_service.update_supplier_account(
        db,
        supplier_id=supplier_id,
        account_id=account_id,
        organization_id=current_user.organization_id,
        account_number=body.account_number,
        credit_terms=body.credit_terms,
        is_active=body.is_active,
    )


@router.delete("/{supplier_id}/accounts/{account_id}")
def delete_account(
    supplier_id: UUID,
    account_id: UUID,
    db: DbSession,
    current_user: CurrentUser,
):
    supplier_service.delete_supplier_account(db, supplier_id, account_id, current_user.organization_id)
    return {"message": "Deleted"}
