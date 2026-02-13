import logging
from decimal import Decimal
from uuid import UUID, uuid4

from fastapi import HTTPException, status
from sqlalchemy.orm import Session, joinedload

from app.db.utils import org_id_eq
from app.models.shopping_list import ShoppingList, ShoppingListItem
from app.models.product import Product

logger = logging.getLogger(__name__)


def _item_out(i: ShoppingListItem) -> dict:
    supplier_id = None
    supplier_name = "Unassigned"

    if i.product is not None:
        preferred_supplier_id = None
        extra_data = i.product.extra_data if isinstance(i.product.extra_data, dict) else {}
        preferred_supplier_id_raw = extra_data.get("preferred_supplier_id")
        if preferred_supplier_id_raw:
            preferred_supplier_id = str(preferred_supplier_id_raw)

        supplier_products = [
            sp for sp in (getattr(i.product, "supplier_products", None) or []) if getattr(sp, "is_available", False)
        ]

        selected_supplier_product = None
        if preferred_supplier_id:
            selected_supplier_product = next(
                (sp for sp in supplier_products if str(sp.supplier_id) == preferred_supplier_id),
                None,
            )

        if selected_supplier_product is None and supplier_products:
            selected_supplier_product = supplier_products[0]

        if selected_supplier_product is not None:
            supplier_id = str(selected_supplier_product.supplier_id)
            supplier_name = (
                selected_supplier_product.supplier.name
                if getattr(selected_supplier_product, "supplier", None) is not None
                else "Unknown supplier"
            )
        elif preferred_supplier_id:
            supplier_id = preferred_supplier_id
            supplier_name = "Unknown supplier"

    out = {
        "id": str(i.id),
        "shoppingListId": str(i.shopping_list_id),
        "productId": str(i.product_id),
        "supplierId": supplier_id,
        "supplierName": supplier_name,
        "quantity": float(i.quantity) if i.quantity is not None else 0,
        "unit": i.unit,
        "notes": i.notes,
        "checked": i.checked,
        "sortOrder": i.sort_order,
        "createdAt": i.created_at.isoformat() if i.created_at else None,
    }
    if i.product is not None:
        out["productName"] = i.product.name
    return out


def _group_items_by_supplier(items: list[dict]) -> list[dict]:
    grouped: dict[str, dict] = {}

    for item in items:
        supplier_id = item.get("supplierId")
        supplier_name = item.get("supplierName") or "Unassigned"
        key = supplier_id or f"name:{supplier_name.lower()}"

        if key not in grouped:
            grouped[key] = {
                "supplierId": supplier_id,
                "supplierName": supplier_name,
                "items": [],
                "itemCount": 0,
            }

        grouped[key]["items"].append(item)
        grouped[key]["itemCount"] += 1

    ordered_groups = list(grouped.values())
    ordered_groups.sort(key=lambda g: (g["supplierName"] == "Unassigned", g["supplierName"].lower()))
    return ordered_groups


def _list_out(sl: ShoppingList) -> dict:
    return {
        "id": str(sl.id),
        "name": sl.name,
        "organizationId": str(sl.organization_id),
        "locationId": str(sl.location_id) if sl.location_id else None,
        "createdBy": str(sl.created_by),
        "createdAt": sl.created_at.isoformat() if sl.created_at else None,
        "updatedAt": sl.updated_at.isoformat() if sl.updated_at else None,
    }


def _list_detail(sl: ShoppingList) -> dict:
    out = _list_out(sl)
    items = [_item_out(i) for i in sorted(sl.items, key=lambda x: (x.sort_order, x.created_at))]
    out["items"] = items
    out["supplierGroups"] = _group_items_by_supplier(items)
    return out


def list_lists(
    db: Session,
    organization_id: UUID,
    page: int = 1,
    limit: int = 25,
) -> dict:
    limit = min(max(limit, 1), 100)
    offset = (page - 1) * limit
    empty_response = {
        "shoppingLists": [],
        "pagination": {"page": page, "limit": limit, "total": 0, "pages": 0},
    }
    try:
        q = (
            db.query(ShoppingList)
            .filter(org_id_eq(ShoppingList.organization_id, organization_id))
        )
        total = q.count()
    except Exception as e:
        logger.exception("list_lists count failed: %s", e)
        return empty_response
    try:
        lists = q.order_by(ShoppingList.updated_at.desc().nulls_last(), ShoppingList.created_at.desc()).offset(offset).limit(limit).all()
    except Exception as e:
        logger.warning("list_lists order_by failed, retrying with created_at only: %s", e)
        try:
            q2 = db.query(ShoppingList).filter(org_id_eq(ShoppingList.organization_id, organization_id))
            lists = q2.order_by(ShoppingList.created_at.desc()).offset(offset).limit(limit).all()
        except Exception as e2:
            logger.exception("list_lists fallback query failed: %s", e2)
            return empty_response
    out = []
    for sl in lists:
        try:
            out.append(_list_out(sl))
        except Exception as e:
            logger.warning("_list_out failed for list %s: %s", getattr(sl, "id", "?"), e)
    return {
        "shoppingLists": out,
        "pagination": {
            "page": page,
            "limit": limit,
            "total": total,
            "pages": (total + limit - 1) // limit if limit else 0,
        },
    }


def get_list(db: Session, list_id: UUID, organization_id: UUID) -> dict:
    from sqlalchemy.orm import joinedload
    sl = (
        db.query(ShoppingList)
        .options(joinedload(ShoppingList.items).joinedload(ShoppingListItem.product))
        .filter(ShoppingList.id == list_id, org_id_eq(ShoppingList.organization_id, organization_id))
        .first()
    )
    if not sl:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Shopping list not found")
    return _list_detail(sl)


def create_list(
    db: Session,
    organization_id: UUID,
    created_by: UUID,
    name: str,
    location_id: UUID | None = None,
) -> dict:
    name = name.strip()
    sl = ShoppingList(
        id=uuid4(),
        name=name,
        organization_id=organization_id,
        location_id=location_id,
        created_by=created_by,
    )
    db.add(sl)
    db.commit()
    db.refresh(sl)
    return _list_detail(sl)


def update_list(
    db: Session,
    list_id: UUID,
    organization_id: UUID,
    name: str | None = None,
    location_id: UUID | None = None,
) -> dict:
    sl = (
        db.query(ShoppingList)
        .filter(ShoppingList.id == list_id, org_id_eq(ShoppingList.organization_id, organization_id))
        .first()
    )
    if not sl:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Shopping list not found")
    if name is not None:
        sl.name = name.strip()
    if location_id is not None:
        sl.location_id = location_id
    db.commit()
    db.refresh(sl)
    return _list_detail(sl)


def delete_list(db: Session, list_id: UUID, organization_id: UUID) -> None:
    sl = (
        db.query(ShoppingList)
        .filter(ShoppingList.id == list_id, org_id_eq(ShoppingList.organization_id, organization_id))
        .first()
    )
    if not sl:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Shopping list not found")
    db.delete(sl)
    db.commit()


def list_items(db: Session, list_id: UUID, organization_id: UUID) -> dict:
    sl = (
        db.query(ShoppingList)
        .filter(ShoppingList.id == list_id, org_id_eq(ShoppingList.organization_id, organization_id))
        .first()
    )
    if not sl:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Shopping list not found")
    items = sorted(sl.items, key=lambda x: (x.sort_order, x.created_at))
    out_items = [_item_out(i) for i in items]
    return {
        "items": out_items,
        "supplierGroups": _group_items_by_supplier(out_items),
    }


def add_item(
    db: Session,
    list_id: UUID,
    organization_id: UUID,
    product_id: UUID,
    quantity: Decimal,
    unit: str,
    notes: str | None = None,
) -> dict:
    sl = (
        db.query(ShoppingList)
        .filter(ShoppingList.id == list_id, org_id_eq(ShoppingList.organization_id, organization_id))
        .first()
    )
    if not sl:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Shopping list not found")
    product = (
        db.query(Product)
        .filter(Product.id == product_id, org_id_eq(Product.organization_id, organization_id))
        .first()
    )
    if not product:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Product not found")
    max_order = db.query(ShoppingListItem).filter(ShoppingListItem.shopping_list_id == list_id).count()
    item = ShoppingListItem(
        id=uuid4(),
        shopping_list_id=list_id,
        product_id=product_id,
        quantity=quantity,
        unit=(unit or "").strip().lower(),
        notes=notes.strip() if notes else None,
        checked=False,
        sort_order=max_order,
    )
    db.add(item)
    db.commit()
    db.refresh(item)
    item_with_product = db.query(ShoppingListItem).options(joinedload(ShoppingListItem.product)).filter(ShoppingListItem.id == item.id).first()
    return _item_out(item_with_product)


def update_item(
    db: Session,
    list_id: UUID,
    item_id: UUID,
    organization_id: UUID,
    quantity: Decimal | None = None,
    unit: str | None = None,
    notes: str | None = None,
    checked: bool | None = None,
    sort_order: int | None = None,
) -> dict:
    item = (
        db.query(ShoppingListItem)
        .join(ShoppingList)
        .filter(
            ShoppingListItem.id == item_id,
            ShoppingListItem.shopping_list_id == list_id,
            org_id_eq(ShoppingList.organization_id, organization_id),
        )
        .first()
    )
    if not item:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Item not found")
    if quantity is not None:
        item.quantity = quantity
    if unit is not None:
        item.unit = (unit or "").strip().lower()
    if notes is not None:
        item.notes = notes.strip() or None
    if checked is not None:
        item.checked = checked
    if sort_order is not None:
        item.sort_order = sort_order
    db.commit()
    db.refresh(item)
    return _item_out(item)


def delete_item(db: Session, list_id: UUID, item_id: UUID, organization_id: UUID) -> None:
    item = (
        db.query(ShoppingListItem)
        .join(ShoppingList)
        .filter(
            ShoppingListItem.id == item_id,
            ShoppingListItem.shopping_list_id == list_id,
            org_id_eq(ShoppingList.organization_id, organization_id),
        )
        .first()
    )
    if not item:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Item not found")
    db.delete(item)
    db.commit()


def check_item(db: Session, list_id: UUID, item_id: UUID, organization_id: UUID, checked: bool) -> dict:
    item = (
        db.query(ShoppingListItem)
        .join(ShoppingList)
        .filter(
            ShoppingListItem.id == item_id,
            ShoppingListItem.shopping_list_id == list_id,
            org_id_eq(ShoppingList.organization_id, organization_id),
        )
        .first()
    )
    if not item:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Item not found")
    item.checked = checked
    db.commit()
    db.refresh(item)
    return _item_out(item)
