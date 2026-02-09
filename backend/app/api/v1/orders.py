from datetime import datetime
from uuid import UUID

from fastapi import APIRouter, Depends, Query
from app.core.deps import CurrentUser, DbSession
from app.services import order_service
from app.schemas.order_schema import OrderCreate, OrderUpdate

router = APIRouter(prefix="/orders", tags=["orders"])


@router.get("")
def list_orders(
    db: DbSession,
    current_user: CurrentUser,
    supplierId: UUID | None = Query(None),
    locationId: UUID | None = Query(None),
    status: str | None = Query(None),
    page: int = Query(1, ge=1),
    limit: int = Query(25, ge=1, le=100),
):
    return order_service.list_orders(
        db,
        organization_id=current_user.organization_id,
        supplier_id=supplierId,
        location_id=locationId,
        status=status,
        page=page,
        limit=limit,
    )


@router.get("/{order_id}")
def get_order(
    order_id: UUID,
    db: DbSession,
    current_user: CurrentUser,
):
    return order_service.get_order(db, order_id, current_user.organization_id)


@router.post("")
def create_order(
    body: OrderCreate,
    db: DbSession,
    current_user: CurrentUser,
):
    lines = [{"product_id": l.product_id, "quantity": l.quantity, "unit_price": l.unit_price, "notes": l.notes} for l in body.order_lines]
    return order_service.create_order(
        db,
        organization_id=current_user.organization_id,
        requested_by=current_user.id,
        supplier_id=body.supplier_id,
        location_id=body.location_id,
        order_lines=lines,
        notes=body.notes,
        expected_date=body.expected_date,
    )


@router.put("/{order_id}")
def update_order(
    order_id: UUID,
    body: OrderUpdate,
    db: DbSession,
    current_user: CurrentUser,
):
    lines = None
    if body.order_lines is not None:
        lines = [{"product_id": l.product_id, "quantity": l.quantity, "unit_price": l.unit_price, "notes": l.notes} for l in body.order_lines]
    return order_service.update_order(
        db,
        order_id=order_id,
        organization_id=current_user.organization_id,
        status=body.status,
        notes=body.notes,
        expected_date=body.expected_date,
        order_lines=lines,
    )


@router.delete("/{order_id}")
def delete_order(
    order_id: UUID,
    db: DbSession,
    current_user: CurrentUser,
):
    order_service.delete_order(db, order_id, current_user.organization_id)
    return {"message": "Deleted"}
