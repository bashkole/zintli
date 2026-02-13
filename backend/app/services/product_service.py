import csv
import io
import json
import logging
from uuid import UUID, uuid4

from sqlalchemy.orm import Session
from sqlalchemy import or_
from fastapi import HTTPException, status

from app.db.utils import org_id_eq
from app.models.product import Product
from app.models.supplier import Supplier

logger = logging.getLogger(__name__)


def _product_list_item(p: Product, db: Session | None = None) -> dict:
    out = {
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
    extra = p.extra_data if isinstance(p.extra_data, dict) else {}
    if extra:
        out["barcode"] = extra.get("barcode")
        out["tax_type"] = extra.get("tax_type")
        out["upc"] = extra.get("upc")
        out["package_variants"] = extra.get("package_variants")
        out["unit_equivalency"] = extra.get("unit_equivalency")
        out["nutritional_info"] = extra.get("nutritional_info")
        out["pack_size"] = extra.get("pack_size")
        out["cost_per_pack"] = extra.get("cost_per_pack")
        out["pack_unit"] = extra.get("pack_unit")
        out["preferred_unit"] = extra.get("preferred_unit")
        pref_supplier_id = extra.get("preferred_supplier_id")
        pack_size = extra.get("pack_size") or 0
        cost_per_pack = extra.get("cost_per_pack") or 0
        has_pack_data = pack_size or cost_per_pack
        unit_cost = (float(cost_per_pack) / float(pack_size)) if pack_size else 0
        if pref_supplier_id and db:
            try:
                supp = db.query(Supplier).filter(
                    Supplier.id == UUID(str(pref_supplier_id)),
                    org_id_eq(Supplier.organization_id, p.organization_id),
                ).first()
                if supp:
                    out["preferred_supplier"] = {
                        "id": str(supp.id),
                        "name": supp.name,
                        "color": supp.color,
                        "unit_cost": unit_cost,
                    }
                elif has_pack_data:
                    out["preferred_supplier"] = {"id": None, "name": "", "color": None, "unit_cost": unit_cost}
            except (ValueError, TypeError):
                if has_pack_data:
                    out["preferred_supplier"] = {"id": None, "name": "", "color": None, "unit_cost": unit_cost}
        elif has_pack_data:
            out["preferred_supplier"] = {"id": None, "name": "", "color": None, "unit_cost": unit_cost}
    return out


def _product_detail(p: Product, db: Session | None = None) -> dict:
    out = {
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
    extra = p.extra_data if isinstance(p.extra_data, dict) else {}
    if extra:
        out["barcode"] = extra.get("barcode")
        out["tax_type"] = extra.get("tax_type")
        out["upc"] = extra.get("upc")
        out["package_variants"] = extra.get("package_variants")
        out["unit_equivalency"] = extra.get("unit_equivalency")
        out["nutritional_info"] = extra.get("nutritional_info")
        out["pack_size"] = extra.get("pack_size")
        out["cost_per_pack"] = extra.get("cost_per_pack")
        out["pack_unit"] = extra.get("pack_unit")
        out["preferred_unit"] = extra.get("preferred_unit")
        out["preferred_supplier_id"] = extra.get("preferred_supplier_id")
        pref_supplier_id = extra.get("preferred_supplier_id")
        pack_size = extra.get("pack_size") or 0
        cost_per_pack = extra.get("cost_per_pack") or 0
        has_pack_data = pack_size or cost_per_pack
        unit_cost = (float(cost_per_pack) / float(pack_size)) if pack_size else 0
        if pref_supplier_id and db:
            try:
                supp = db.query(Supplier).filter(
                    Supplier.id == UUID(str(pref_supplier_id)),
                    org_id_eq(Supplier.organization_id, p.organization_id),
                ).first()
                if supp:
                    out["preferred_supplier"] = {
                        "id": str(supp.id),
                        "name": supp.name,
                        "color": supp.color,
                        "unit_cost": unit_cost,
                    }
                elif has_pack_data:
                    out["preferred_supplier"] = {"id": None, "name": "", "color": None, "unit_cost": unit_cost}
            except (ValueError, TypeError):
                if has_pack_data:
                    out["preferred_supplier"] = {"id": None, "name": "", "color": None, "unit_cost": unit_cost}
        elif has_pack_data:
            out["preferred_supplier"] = {"id": None, "name": "", "color": None, "unit_cost": unit_cost}
    return out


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
        q = db.query(Product).filter(org_id_eq(Product.organization_id, organization_id))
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
            out.append(_product_list_item(p, db))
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
    p = db.query(Product).filter(Product.id == product_id, org_id_eq(Product.organization_id, organization_id)).first()
    if not p:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Product not found")
    return _product_detail(p, db)


def _build_extra_data(
    barcode: str | None = None,
    tax_type: str | None = None,
    upc: str | None = None,
    package_variants: list | None = None,
    unit_equivalency: dict | None = None,
    nutritional_info: dict | None = None,
    pack_size: float | None = None,
    cost_per_pack: float | None = None,
    pack_unit: str | None = None,
    preferred_unit: str | None = None,
    preferred_supplier_id: UUID | str | None = None,
) -> dict | None:
    extra = {}
    if barcode is not None:
        extra["barcode"] = barcode
    if tax_type is not None:
        extra["tax_type"] = tax_type
    if upc is not None:
        extra["upc"] = upc
    if package_variants is not None:
        extra["package_variants"] = package_variants
    if unit_equivalency is not None:
        extra["unit_equivalency"] = unit_equivalency
    if nutritional_info is not None:
        extra["nutritional_info"] = nutritional_info
    if pack_size is not None:
        extra["pack_size"] = pack_size
    if cost_per_pack is not None:
        extra["cost_per_pack"] = cost_per_pack
    if pack_unit is not None:
        extra["pack_unit"] = (pack_unit or "").strip().lower()
    if preferred_unit is not None:
        extra["preferred_unit"] = (preferred_unit or "").strip().lower()
    if preferred_supplier_id is not None:
        extra["preferred_supplier_id"] = str(preferred_supplier_id)
    return extra if extra else None


def create_product(
    db: Session,
    organization_id: UUID,
    name: str,
    category: str,
    unit: str,
    description: str | None = None,
    sku: str | None = None,
    barcode: str | None = None,
    tax_type: str | None = None,
    upc: str | None = None,
    package_variants: list | None = None,
    unit_equivalency: dict | None = None,
    nutritional_info: dict | None = None,
    pack_size: float | None = None,
    cost_per_pack: float | None = None,
    pack_unit: str | None = None,
    preferred_unit: str | None = None,
    preferred_supplier_id: UUID | str | None = None,
) -> dict:
    name = name.strip()
    category = category.strip() or "Uncategorized"
    unit = (unit or "").strip().lower()
    if sku:
        sku = sku.strip()
        existing = db.query(Product).filter(Product.sku == sku).first()
        if existing:
            raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="SKU already exists")

    extra_data = _build_extra_data(
        barcode=barcode,
        tax_type=tax_type,
        upc=upc,
        package_variants=package_variants,
        unit_equivalency=unit_equivalency,
        nutritional_info=nutritional_info,
        pack_size=pack_size,
        cost_per_pack=cost_per_pack,
        pack_unit=pack_unit,
        preferred_unit=preferred_unit,
        preferred_supplier_id=preferred_supplier_id,
    )

    p = Product(
        id=uuid4(),
        name=name,
        description=description.strip() if description else None,
        category=category,
        sku=sku or None,
        unit=unit,
        organization_id=organization_id,
        is_active=True,
        extra_data=extra_data,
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
    barcode: str | None = None,
    tax_type: str | None = None,
    upc: str | None = None,
    package_variants: list | None = None,
    unit_equivalency: dict | None = None,
    nutritional_info: dict | None = None,
    pack_size: float | None = None,
    cost_per_pack: float | None = None,
    pack_unit: str | None = None,
    preferred_unit: str | None = None,
    preferred_supplier_id: UUID | str | None = None,
) -> dict:
    p = db.query(Product).filter(Product.id == product_id, org_id_eq(Product.organization_id, organization_id)).first()
    if not p:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Product not found")

    if name is not None:
        p.name = name.strip()
    if description is not None:
        p.description = description.strip() or None
    if category is not None:
        p.category = category.strip() or "Uncategorized"
    if sku is not None:
        sku_val = sku.strip() or None
        if sku_val:
            other = db.query(Product).filter(Product.sku == sku_val, Product.id != product_id).first()
            if other:
                raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="SKU already exists")
        p.sku = sku_val
    if unit is not None:
        p.unit = (unit or "").strip().lower()
    if is_active is not None:
        p.is_active = is_active

    extra = dict(p.extra_data) if isinstance(p.extra_data, dict) else {}
    extra_update = _build_extra_data(
        barcode=barcode,
        tax_type=tax_type,
        upc=upc,
        package_variants=package_variants,
        unit_equivalency=unit_equivalency,
        nutritional_info=nutritional_info,
        pack_size=pack_size,
        cost_per_pack=cost_per_pack,
        pack_unit=pack_unit,
        preferred_unit=preferred_unit,
        preferred_supplier_id=preferred_supplier_id,
    )
    if extra_update:
        extra.update(extra_update)
        p.extra_data = extra if extra else None

    db.commit()
    db.refresh(p)
    return _product_detail(p)


def delete_product(db: Session, product_id: UUID, organization_id: UUID) -> None:
    p = db.query(Product).filter(Product.id == product_id, org_id_eq(Product.organization_id, organization_id)).first()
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

CATALOGUE_CSV_COLUMNS = [
    "name", "description", "category", "sku", "unit", "is_active",
    "organization_id",
    "barcode", "tax_type",
    "base_quantity", "base_unit", "equivalent_quantity", "equivalent_unit",
    "calories", "protein", "carbs", "fat", "fiber", "sodium",
    "pack_size", "pack_unit", "cost_per_pack", "preferred_supplier_id",
    "package_variants",
]


def _extra_to_csv_row(extra: dict) -> dict:
    row = {}
    row["barcode"] = extra.get("barcode") or ""
    row["tax_type"] = extra.get("tax_type") or ""
    ue = extra.get("unit_equivalency") or {}
    if isinstance(ue, dict):
        row["base_quantity"] = ue.get("base_quantity") if ue.get("base_quantity") is not None else ""
        row["base_unit"] = ue.get("base_unit") or ""
        row["equivalent_quantity"] = ue.get("equivalent_quantity") if ue.get("equivalent_quantity") is not None else ""
        row["equivalent_unit"] = ue.get("equivalent_unit") or ""
    else:
        row["base_quantity"] = row["base_unit"] = row["equivalent_quantity"] = row["equivalent_unit"] = ""
    ni = extra.get("nutritional_info") or {}
    if isinstance(ni, dict):
        row["calories"] = ni.get("calories") if ni.get("calories") is not None else ""
        row["protein"] = ni.get("protein") if ni.get("protein") is not None else ""
        row["carbs"] = ni.get("carbs") if ni.get("carbs") is not None else ""
        row["fat"] = ni.get("fat") if ni.get("fat") is not None else ""
        row["fiber"] = ni.get("fiber") if ni.get("fiber") is not None else ""
        row["sodium"] = ni.get("sodium") if ni.get("sodium") is not None else ""
    else:
        row["calories"] = row["protein"] = row["carbs"] = row["fat"] = row["fiber"] = row["sodium"] = ""
    row["pack_size"] = extra.get("pack_size") if extra.get("pack_size") is not None else ""
    row["pack_unit"] = extra.get("pack_unit") or ""
    row["cost_per_pack"] = extra.get("cost_per_pack") if extra.get("cost_per_pack") is not None else ""
    row["preferred_supplier_id"] = extra.get("preferred_supplier_id") or ""
    pv = extra.get("package_variants")
    if pv and isinstance(pv, list):
        row["package_variants"] = json.dumps(pv)
    else:
        row["package_variants"] = ""
    return row


def export_ingredients_catalogue(db: Session, organization_id: UUID, include_inactive: bool = False) -> bytes:
    q = db.query(Product).filter(org_id_eq(Product.organization_id, organization_id))
    if not include_inactive:
        q = q.filter(Product.is_active == True)
    products = q.order_by(Product.name).all()
    buf = io.StringIO()
    writer = csv.DictWriter(buf, fieldnames=CATALOGUE_CSV_COLUMNS, extrasaction="ignore")
    writer.writeheader()
    for p in products:
        extra = p.extra_data if isinstance(p.extra_data, dict) else {}
        row = {
            "name": p.name or "",
            "description": p.description or "",
            "category": p.category or "",
            "sku": p.sku or "",
            "unit": p.unit or "",
            "is_active": "true" if p.is_active else "false",
            "organization_id": str(p.organization_id),
        }
        row.update(_extra_to_csv_row(extra))
        writer.writerow(row)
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
    def _parse_extra(raw: dict) -> dict | None:
        extra = {}
        barcode = (raw.get("barcode") or "").strip() or None
        if barcode is not None:
            extra["barcode"] = barcode
        tax_type = (raw.get("tax_type") or "").strip() or None
        if tax_type:
            extra["tax_type"] = tax_type
        base_q = raw.get("base_quantity")
        eq_q = raw.get("equivalent_quantity")
        base_u = (raw.get("base_unit") or "").strip()
        eq_u = (raw.get("equivalent_unit") or "").strip()
        if base_u or eq_u or (base_q is not None and base_q != "") or (eq_q is not None and eq_q != ""):
            try:
                extra["unit_equivalency"] = {
                    "base_quantity": float(base_q) if base_q not in (None, "") else 1,
                    "base_unit": (base_u or unit or "unit").lower(),
                    "equivalent_quantity": float(eq_q) if eq_q not in (None, "") else 0,
                    "equivalent_unit": eq_u.lower(),
                }
            except (TypeError, ValueError):
                pass
        cal = raw.get("calories")
        pro = raw.get("protein")
        car = raw.get("carbs")
        fat = raw.get("fat")
        fib = raw.get("fiber")
        sod = raw.get("sodium")
        if any(x not in (None, "") for x in (cal, pro, car, fat, fib, sod)):
            ni = {}
            try:
                if cal not in (None, ""): ni["calories"] = float(cal)
                if pro not in (None, ""): ni["protein"] = float(pro)
                if car not in (None, ""): ni["carbs"] = float(car)
                if fat not in (None, ""): ni["fat"] = float(fat)
                if fib not in (None, ""): ni["fiber"] = float(fib)
                if sod not in (None, ""): ni["sodium"] = float(sod)
                if ni:
                    extra["nutritional_info"] = ni
            except (TypeError, ValueError):
                pass
        pack_s = raw.get("pack_size")
        cost_p = raw.get("cost_per_pack")
        pack_u = (raw.get("pack_unit") or "").strip() or None
        if pack_s not in (None, "") or cost_p not in (None, "") or pack_u:
            try:
                if pack_s not in (None, ""):
                    extra["pack_size"] = float(pack_s)
                if cost_p not in (None, ""):
                    extra["cost_per_pack"] = float(cost_p)
                if pack_u:
                    extra["pack_unit"] = pack_u.lower()
            except (TypeError, ValueError):
                pass
        pref_sup = (raw.get("preferred_supplier_id") or "").strip() or None
        if pref_sup:
            try:
                UUID(pref_sup)
                extra["preferred_supplier_id"] = pref_sup
            except (ValueError, TypeError):
                pass
        pv_str = (raw.get("package_variants") or "").strip()
        if pv_str:
            try:
                pv = json.loads(pv_str)
                if isinstance(pv, list):
                    extra["package_variants"] = pv
            except (json.JSONDecodeError, TypeError):
                pass
        return extra if extra else None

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
        unit = ((raw.get("unit") or "").strip().lower() or "pcs")
        is_active_raw = (raw.get("is_active") or "true").strip().lower()
        is_active = is_active_raw not in ("false", "0", "no", "n")
        extra_data = _parse_extra(raw)
        try:
            existing = None
            if sku:
                existing = db.query(Product).filter(
                    org_id_eq(Product.organization_id, organization_id),
                    Product.sku == sku,
                ).first()
            if not existing:
                existing = db.query(Product).filter(
                    org_id_eq(Product.organization_id, organization_id),
                    Product.name == name,
                ).first()
            if existing:
                existing.description = description
                existing.category = category
                existing.unit = unit
                existing.is_active = is_active
                if extra_data:
                    existing_extra = dict(existing.extra_data) if isinstance(existing.extra_data, dict) else {}
                    existing_extra.update(extra_data)
                    existing.extra_data = existing_extra
                if sku is not None:
                    other = db.query(Product).filter(
                        Product.sku == sku,
                        org_id_eq(Product.organization_id, organization_id),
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
                    extra_data=extra_data,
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
