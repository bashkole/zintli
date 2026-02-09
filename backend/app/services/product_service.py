import csv
import io
import logging
from uuid import UUID, uuid4

from sqlalchemy.orm import Session
from sqlalchemy import or_
from fastapi import HTTPException, status

from app.models.product import Product

logger = logging.getLogger(__name__)


def _product_list_item(p: Product) -> dict:
    return {
        "id": str(p.id),
        "name": p.name,
        "description": p.description,
        "category": p.category,
        "sku": p.sku,
        "unit": p.unit,
        "organizationId": str(p.organization_id),
        "isActive": p.is_active,
        "createdAt": p.created_at.isoformat() if p.created_at else None,
    }


def _product_detail(p: Product) -> dict:
    return {
        "id": str(p.id),
        "name": p.name,
        "description": p.description,
        "category": p.category,
        "sku": p.sku,
        "unit": p.unit,
        "organizationId": str(p.organization_id),
        "isActive": p.is_active,
        "createdAt": p.created_at.isoformat() if p.created_at else None,
        "updatedAt": p.updated_at.isoformat() if p.updated_at else None,
    }


def list_products(
    db: Session,
    organization_id: UUID,
    search: str | None = None,
    category: str | None = None,
    include_inactive: bool = False,
    page: int = 1,
    limit: int = 25,
) -> dict:
    limit = min(max(limit, 1), 100)
    offset = (page - 1) * limit
    empty_response = {
        "products": [],
        "pagination": {"page": page, "limit": limit, "total": 0, "pages": 0},
    }
    try:
        q = db.query(Product).filter(Product.organization_id == organization_id)
        if not include_inactive:
            q = q.filter(Product.is_active == True)
        if search:
            s = f"%{search}%"
            q = q.filter(
                or_(
                    Product.name.ilike(s),
                    Product.description.ilike(s),
                    Product.sku.ilike(s),
                )
            )
        if category:
            q = q.filter(Product.category == category)
        total = q.count()
    except Exception as e:
        logger.exception("list_products count failed: %s", e)
        return empty_response
    try:
        products = q.order_by(Product.name).offset(offset).limit(limit).all()
    except Exception as e:
        logger.exception("list_products query failed: %s", e)
        return empty_response
    out = []
    for p in products:
        try:
            out.append(_product_list_item(p))
        except Exception as e:
            logger.warning("_product_list_item failed for product %s: %s", getattr(p, "id", "?"), e)
    return {
        "products": out,
        "pagination": {
            "page": page,
            "limit": limit,
            "total": total,
            "pages": (total + limit - 1) // limit if limit else 0,
        },
    }


def get_product(db: Session, product_id: UUID, organization_id: UUID) -> dict:
    p = db.query(Product).filter(Product.id == product_id, Product.organization_id == organization_id).first()
    if not p:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Product not found")
    return _product_detail(p)


def create_product(
    db: Session,
    organization_id: UUID,
    name: str,
    category: str,
    unit: str,
    description: str | None = None,
    sku: str | None = None,
) -> dict:
    name = name.strip()
    category = category.strip() or "Uncategorized"
    unit = unit.strip()
    if sku:
        sku = sku.strip()
        existing = db.query(Product).filter(Product.sku == sku).first()
        if existing:
            raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="SKU already exists")

    p = Product(
        id=uuid4(),
        name=name,
        description=description.strip() if description else None,
        category=category,
        sku=sku or None,
        unit=unit,
        organization_id=organization_id,
        is_active=True,
    )
    db.add(p)
    db.commit()
    db.refresh(p)
    return _product_detail(p)


def update_product(
    db: Session,
    product_id: UUID,
    organization_id: UUID,
    name: str | None = None,
    description: str | None = None,
    category: str | None = None,
    sku: str | None = None,
    unit: str | None = None,
    is_active: bool | None = None,
) -> dict:
    p = db.query(Product).filter(Product.id == product_id, Product.organization_id == organization_id).first()
    if not p:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Product not found")

    if name is not None:
        p.name = name.strip()
    if description is not None:
        p.description = description.strip() or None
    if category is not None:
        p.category = category.strip() or "Uncategorized"
    if sku is not None:
        sku = sku.strip() or None
        if sku:
            other = db.query(Product).filter(Product.sku == sku, Product.id != product_id).first()
            if other:
                raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="SKU already exists")
        p.sku = sku
    if unit is not None:
        p.unit = unit.strip()
    if is_active is not None:
        p.is_active = is_active

    db.commit()
    db.refresh(p)
    return _product_detail(p)


def delete_product(db: Session, product_id: UUID, organization_id: UUID) -> None:
    p = db.query(Product).filter(Product.id == product_id, Product.organization_id == organization_id).first()
    if not p:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Product not found")
    db.delete(p)
    db.commit()


# In-memory units for compatibility with Express /api/unit
DEFAULT_UNITS = [
    {"id": "1", "name": "kg"},
    {"id": "2", "name": "g"},
    {"id": "3", "name": "l"},
    {"id": "4", "name": "ml"},
    {"id": "5", "name": "pcs"},
    {"id": "6", "name": "cup"},
    {"id": "7", "name": "tbsp"},
    {"id": "8", "name": "tsp"},
    {"id": "9", "name": "unit"},
]


def list_units() -> list[dict]:
    return list(DEFAULT_UNITS)


# Catalogue export/import (CSV), org-scoped

CATALOGUE_CSV_COLUMNS = ["name", "description", "category", "sku", "unit", "is_active"]


def export_ingredients_catalogue(db: Session, organization_id: UUID, include_inactive: bool = False) -> bytes:
    q = db.query(Product).filter(Product.organization_id == organization_id)
    if not include_inactive:
        q = q.filter(Product.is_active == True)
    products = q.order_by(Product.name).all()
    buf = io.StringIO()
    writer = csv.DictWriter(buf, fieldnames=CATALOGUE_CSV_COLUMNS, extrasaction="ignore")
    writer.writeheader()
    for p in products:
        writer.writerow({
            "name": p.name or "",
            "description": p.description or "",
            "category": p.category or "",
            "sku": p.sku or "",
            "unit": p.unit or "",
            "is_active": "true" if p.is_active else "false",
        })
    return buf.getvalue().encode("utf-8-sig")


def import_ingredients_catalogue(
    db: Session,
    organization_id: UUID,
    content: bytes,
) -> dict:
    try:
        text = content.decode("utf-8-sig").strip()
    except UnicodeDecodeError:
        try:
            text = content.decode("utf-8").strip()
        except UnicodeDecodeError:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="File must be UTF-8 encoded",
            )
    if not text:
        return {"created": 0, "updated": 0, "errors": [], "message": "File is empty"}
    reader = csv.DictReader(io.StringIO(text))
    if not reader.fieldnames:
        return {"created": 0, "updated": 0, "errors": [], "message": "No header row"}
    # Normalize column names (strip, lower)
    fieldnames = [f.strip().lower().replace(" ", "_") for f in (reader.fieldnames or [])]
    if "name" not in fieldnames:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="CSV must have a 'name' column",
        )
    created = 0
    updated = 0
    errors: list[dict] = []
    for row_num, row in enumerate(reader, start=2):
        raw = {k.strip().lower().replace(" ", "_"): v for k, v in row.items() if k}
        name = (raw.get("name") or "").strip()
        if not name:
            continue
        description = (raw.get("description") or "").strip() or None
        category = (raw.get("category") or "").strip() or "Uncategorized"
        sku = (raw.get("sku") or "").strip() or None
        unit = (raw.get("unit") or "").strip() or "pcs"
        is_active_raw = (raw.get("is_active") or "true").strip().lower()
        is_active = is_active_raw not in ("false", "0", "no", "n")
        try:
            existing = None
            if sku:
                existing = db.query(Product).filter(
                    Product.organization_id == organization_id,
                    Product.sku == sku,
                ).first()
            if not existing:
                existing = db.query(Product).filter(
                    Product.organization_id == organization_id,
                    Product.name == name,
                ).first()
            if existing:
                existing.description = description
                existing.category = category
                existing.unit = unit
                existing.is_active = is_active
                if sku is not None:
                    other = db.query(Product).filter(
                        Product.sku == sku,
                        Product.organization_id == organization_id,
                        Product.id != existing.id,
                    ).first()
                    if other:
                        errors.append({"row": row_num, "name": name, "error": "SKU already used by another product"})
                        continue
                    existing.sku = sku
                updated += 1
            else:
                if sku:
                    other = db.query(Product).filter(Product.sku == sku).first()
                    if other:
                        errors.append({"row": row_num, "name": name, "error": "SKU already exists globally"})
                        continue
                p = Product(
                    id=uuid4(),
                    name=name,
                    description=description,
                    category=category,
                    sku=sku,
                    unit=unit,
                    organization_id=organization_id,
                    is_active=is_active,
                )
                db.add(p)
                created += 1
        except Exception as e:
            errors.append({"row": row_num, "name": name, "error": str(e)})
    db.commit()
    return {
        "created": created,
        "updated": updated,
        "errors": errors,
        "message": f"Created {created}, updated {updated}" + (f"; {len(errors)} row(s) had errors" if errors else ""),
    }
