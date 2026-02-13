from datetime import datetime, timezone
from decimal import Decimal
from uuid import UUID, uuid4
import random
import string

from sqlalchemy.orm import Session
from sqlalchemy import or_
from fastapi import HTTPException, status

from app.db.utils import org_id_eq
from app.models.order_model import Order, OrderLine
from app.models.supplier import Supplier
from app.models.product import Product


def _gen_order_number() -> str:
    ts = datetime.now(timezone.utc).strftime("%Y%m%d%H%M")
    r = "".join(random.choices(string.ascii_uppercase + string.digits, k=6))
    return f"ORD-{ts}-{r}"


def _line_out(l: OrderLine) -> dict:
    return {
        "id": str(l.id),
        "orderId": str(l.order_id),
        "productId": str(l.product_id),
        "quantity": l.quantity,
        "unitPrice": float(l.unit_price) if l.unit_price is not None else 0,
        "totalPrice": float(l.total_price) if l.total_price is not None else 0,
        "notes": l.notes,
    }


def _order_list(o: Order) -> dict:
    return {
        "id": str(o.id),
        "orderNumber": o.order_number,
        "supplierId": str(o.supplier_id),
        "locationId": str(o.location_id),
        "status": o.status,
        "totalAmount": float(o.total_amount) if o.total_amount is not None else 0,
        "organizationId": str(o.organization_id),
        "createdAt": o.created_at.isoformat() if o.created_at else None,
    }


def _order_detail(o: Order) -> dict:
    out = {
        "id": str(o.id),
        "orderNumber": o.order_number,
        "supplierId": str(o.supplier_id),
        "locationId": str(o.location_id),
        "status": o.status,
        "totalAmount": float(o.total_amount) if o.total_amount is not None else 0,
        "notes": o.notes,
        "requestedBy": str(o.requested_by),
        "approvedBy": str(o.approved_by) if o.approved_by else None,
        "approvedAt": o.approved_at.isoformat() if o.approved_at else None,
        "expectedDate": o.expected_date.isoformat() if o.expected_date else None,
        "organizationId": str(o.organization_id),
        "createdAt": o.created_at.isoformat() if o.created_at else None,
        "updatedAt": o.updated_at.isoformat() if o.updated_at else None,
    }
    out["orderLines"] = [_line_out(l) for l in o.order_lines]
    return out


def list_orders(
    db: Session,
    organization_id: UUID,
    supplier_id: UUID | None = None,
    location_id: UUID | None = None,
    status: str | None = None,
    page: int = 1,
    limit: int = 25,
) -> dict:
    limit = min(max(limit, 1), 100)
    offset = (page - 1) * limit
    q = db.query(Order).filter(org_id_eq(Order.organization_id, organization_id))
    if supplier_id:
        q = q.filter(Order.supplier_id == supplier_id)
    if location_id:
        q = q.filter(Order.location_id == location_id)
    if status:
        q = q.filter(Order.status == status)
    total = q.count()
    orders = q.order_by(Order.created_at.desc()).offset(offset).limit(limit).all()
    return {
        "orders": [_order_list(o) for o in orders],
        "pagination": {"page": page, "limit": limit, "total": total, "pages": (total + limit - 1) // limit if limit else 0},
    }


def get_order(db: Session, order_id: UUID, organization_id: UUID) -> dict:
    o = db.query(Order).filter(Order.id == order_id, org_id_eq(Order.organization_id, organization_id)).first()
    if not o:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Order not found")
    return _order_detail(o)


def create_order(
    db: Session,
    organization_id: UUID,
    requested_by: UUID,
    supplier_id: UUID,
    location_id: UUID,
    order_lines: list[dict],
    notes: str | None = None,
    expected_date: datetime | None = None,
) -> dict:
    s = db.query(Supplier).filter(Supplier.id == supplier_id, org_id_eq(Supplier.organization_id, organization_id)).first()
    if not s:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Supplier not found")
    total = Decimal("0")
    lines = []
    for row in order_lines:
        product_id = row.get("product_id")
        quantity = int(row.get("quantity", 0))
        unit_price = Decimal(str(row.get("unit_price", 0)))
        if quantity < 1:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Quantity must be at least 1")
        p = db.query(Product).filter(Product.id == product_id, org_id_eq(Product.organization_id, organization_id)).first()
        if not p:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=f"Product {product_id} not found")
        line_total = unit_price * quantity
        total += line_total
        lines.append({"product_id": product_id, "quantity": quantity, "unit_price": unit_price, "total_price": line_total, "notes": row.get("notes")})
    order_number = _gen_order_number()
    while db.query(Order).filter(Order.order_number == order_number).first():
        order_number = _gen_order_number()
    o = Order(
        id=uuid4(),
        order_number=order_number,
        supplier_id=supplier_id,
        location_id=location_id,
        status="PENDING",
        total_amount=total,
        notes=notes,
        requested_by=requested_by,
        organization_id=organization_id,
        expected_date=expected_date,
    )
    db.add(o)
    db.flush()
    for line in lines:
        ol = OrderLine(
            id=uuid4(),
            order_id=o.id,
            product_id=line["product_id"],
            quantity=line["quantity"],
            unit_price=line["unit_price"],
            total_price=line["total_price"],
            notes=line.get("notes"),
        )
        db.add(ol)
    db.commit()
    db.refresh(o)
    return _order_detail(o)


def update_order(
    db: Session,
    order_id: UUID,
    organization_id: UUID,
    status: str | None = None,
    notes: str | None = None,
    expected_date: datetime | None = None,
    order_lines: list[dict] | None = None,
) -> dict:
    o = db.query(Order).filter(Order.id == order_id, org_id_eq(Order.organization_id, organization_id)).first()
    if not o:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Order not found")
    if status is not None:
        o.status = status
    if notes is not None:
        o.notes = notes
    if expected_date is not None:
        o.expected_date = expected_date
    if order_lines is not None:
        for ol in o.order_lines:
            db.delete(ol)
        total = Decimal("0")
        for row in order_lines:
            product_id = row.get("product_id")
            quantity = int(row.get("quantity", 0))
            unit_price = Decimal(str(row.get("unit_price", 0)))
            if quantity < 1:
                raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Quantity must be at least 1")
            p = db.query(Product).filter(Product.id == product_id, org_id_eq(Product.organization_id, organization_id)).first()
            if not p:
                raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=f"Product {product_id} not found")
            line_total = unit_price * quantity
            total += line_total
            ol = OrderLine(
                id=uuid4(),
                order_id=o.id,
                product_id=product_id,
                quantity=quantity,
                unit_price=unit_price,
                total_price=line_total,
                notes=row.get("notes"),
            )
            db.add(ol)
        o.total_amount = total
    db.commit()
    db.refresh(o)
    return _order_detail(o)


def delete_order(db: Session, order_id: UUID, organization_id: UUID) -> None:
    o = db.query(Order).filter(Order.id == order_id, org_id_eq(Order.organization_id, organization_id)).first()
    if not o:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Order not found")
    db.delete(o)
    db.commit()
