from uuid import UUID

from fastapi import APIRouter, Depends, Query
from app.core.deps import CurrentUser, DbSession
from app.services import shopping_list_service
from app.schemas.shopping_list import (
    ShoppingListCreate,
    ShoppingListUpdate,
    ShoppingListItemCreate,
    ShoppingListItemUpdate,
)

router = APIRouter(prefix="/shopping-lists", tags=["shopping-lists"])


@router.get("")
def list_shopping_lists(
    db: DbSession,
    current_user: CurrentUser,
    page: int = Query(1, ge=1),
    limit: int = Query(25, ge=1, le=100),
):
    return shopping_list_service.list_lists(
        db,
        organization_id=current_user.organization_id,
        page=page,
        limit=limit,
    )


@router.get("/{list_id}")
def get_shopping_list(
    list_id: UUID,
    db: DbSession,
    current_user: CurrentUser,
):
    return shopping_list_service.get_list(db, list_id, current_user.organization_id)


@router.post("")
def create_shopping_list(
    body: ShoppingListCreate,
    db: DbSession,
    current_user: CurrentUser,
):
    return shopping_list_service.create_list(
        db,
        organization_id=current_user.organization_id,
        created_by=current_user.id,
        name=body.name,
        location_id=body.location_id,
    )


@router.put("/{list_id}")
def update_shopping_list(
    list_id: UUID,
    body: ShoppingListUpdate,
    db: DbSession,
    current_user: CurrentUser,
):
    return shopping_list_service.update_list(
        db,
        list_id=list_id,
        organization_id=current_user.organization_id,
        name=body.name,
        location_id=body.location_id,
    )


@router.delete("/{list_id}")
def delete_shopping_list(
    list_id: UUID,
    db: DbSession,
    current_user: CurrentUser,
):
    shopping_list_service.delete_list(db, list_id, current_user.organization_id)
    return {"message": "Deleted"}


@router.get("/{list_id}/items")
def list_items(
    list_id: UUID,
    db: DbSession,
    current_user: CurrentUser,
):
    return shopping_list_service.list_items(db, list_id, current_user.organization_id)


@router.post("/{list_id}/items")
def add_item(
    list_id: UUID,
    body: ShoppingListItemCreate,
    db: DbSession,
    current_user: CurrentUser,
):
    return shopping_list_service.add_item(
        db,
        list_id=list_id,
        organization_id=current_user.organization_id,
        product_id=body.product_id,
        quantity=body.quantity,
        unit=body.unit,
        notes=body.notes,
    )


@router.put("/{list_id}/items/{item_id}")
def update_item(
    list_id: UUID,
    item_id: UUID,
    body: ShoppingListItemUpdate,
    db: DbSession,
    current_user: CurrentUser,
):
    return shopping_list_service.update_item(
        db,
        list_id=list_id,
        item_id=item_id,
        organization_id=current_user.organization_id,
        quantity=body.quantity,
        unit=body.unit,
        notes=body.notes,
        checked=body.checked,
        sort_order=body.sort_order,
    )


@router.delete("/{list_id}/items/{item_id}")
def delete_item(
    list_id: UUID,
    item_id: UUID,
    db: DbSession,
    current_user: CurrentUser,
):
    shopping_list_service.delete_item(db, list_id, item_id, current_user.organization_id)
    return {"message": "Deleted"}


@router.patch("/{list_id}/items/{item_id}/check")
def check_item(
    list_id: UUID,
    item_id: UUID,
    db: DbSession,
    current_user: CurrentUser,
    checked: bool = Query(..., description="Checked state"),
):
    return shopping_list_service.check_item(
        db, list_id, item_id, current_user.organization_id, checked
    )
