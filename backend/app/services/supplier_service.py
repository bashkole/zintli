from uuid import UUID, uuid4
import re

from sqlalchemy.orm import Session, joinedload
from sqlalchemy import or_
from fastapi import HTTPException, status

from app.db.utils import org_id_eq
from app.models.supplier import Supplier, SupplierAccount
from app.models.location import Location

HEX_COLOR_PATTERN = re.compile(r"^#([0-9A-Fa-f]{3}|[0-9A-Fa-f]{6})$")


def _normalize_color(color: str | None) -> str | None:
    if not color or not isinstance(color, str):
        return None
    s = color.strip()
    if not s:
        return None
    if HEX_COLOR_PATTERN.match(s):
        return s
    if s.startswith("#") and len(s) in (4, 7):
        return s
    return None


def _account_out(a: SupplierAccount) -> dict:
    return {
        "id": str(a.id),
        "supplierId": str(a.supplier_id),
        "locationId": str(a.location_id),
        "accountNumber": a.account_number,
        "creditTerms": a.credit_terms,
        "isActive": a.is_active,
        "createdAt": a.created_at.isoformat() if a.created_at else None,
        "updatedAt": a.updated_at.isoformat() if a.updated_at else None,
    }


def _supplier_list(s: Supplier) -> dict:
    out = {
        "id": str(s.id),
        "name": s.name,
        "contactPerson": s.contact_person,
        "email": s.email,
        "phone": s.phone,
        "organizationId": str(s.organization_id),
        "isActive": s.is_active,
        "logoUri": s.logo_uri,
        "openingHours": s.opening_hours,
        "color": s.color,
        "createdAt": s.created_at.isoformat() if s.created_at else None,
    }
    out["accounts"] = [_account_out(a) for a in s.accounts]
    out["accountsCount"] = len(s.accounts)
    out["accountNumber"] = s.accounts[0].account_number if s.accounts else None
    return out


def _supplier_detail(s: Supplier) -> dict:
    out = {
        "id": str(s.id),
        "name": s.name,
        "contactPerson": s.contact_person,
        "email": s.email,
        "phone": s.phone,
        "address": s.address,
        "organizationId": str(s.organization_id),
        "isActive": s.is_active,
        "notes": s.notes,
        "description": s.description,
        "logoUri": s.logo_uri,
        "openingHours": s.opening_hours,
        "color": s.color,
        "createdAt": s.created_at.isoformat() if s.created_at else None,
        "updatedAt": s.updated_at.isoformat() if s.updated_at else None,
    }
    out["accounts"] = [_account_out(a) for a in s.accounts]
    return out


def list_suppliers(
    db: Session,
    organization_id: UUID,
    search: str | None = None,
    include_inactive: bool = False,
    page: int = 1,
    limit: int = 25,
) -> dict:
    limit = min(max(limit, 1), 100)
    offset = (page - 1) * limit
    q = db.query(Supplier).filter(org_id_eq(Supplier.organization_id, organization_id))
    if not include_inactive:
        q = q.filter(Supplier.is_active == True)
    if search:
        s = f"%{search}%"
        q = q.filter(
            or_(
                Supplier.name.ilike(s),
                Supplier.contact_person.ilike(s),
                Supplier.email.ilike(s),
            )
        )
    total = q.count()
    q = q.options(joinedload(Supplier.accounts))
    suppliers = q.order_by(Supplier.name).offset(offset).limit(limit).all()
    return {
        "suppliers": [_supplier_list(s) for s in suppliers],
        "pagination": {
            "page": page,
            "limit": limit,
            "total": total,
            "pages": (total + limit - 1) // limit if limit else 0,
        },
    }


def get_supplier(db: Session, supplier_id: UUID, organization_id: UUID) -> dict:
    s = (
        db.query(Supplier)
        .options(joinedload(Supplier.accounts))
        .filter(Supplier.id == supplier_id, org_id_eq(Supplier.organization_id, organization_id))
        .first()
    )
    if not s:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Supplier not found")
    return _supplier_detail(s)


def create_supplier(
    db: Session,
    organization_id: UUID,
    name: str,
    contact_person: str | None = None,
    email: str | None = None,
    phone: str | None = None,
    address: dict | None = None,
    notes: str | None = None,
    description: str | None = None,
    is_active: bool = True,
    opening_hours: dict | None = None,
    logo_uri: str | None = None,
    color: str | None = None,
) -> dict:
    name = name.strip()
    s = Supplier(
        id=uuid4(),
        organization_id=organization_id,
        name=name,
        contact_person=contact_person.strip() if contact_person else None,
        email=email.strip() if email else None,
        phone=phone.strip() if phone else None,
        address=address,
        notes=notes.strip() if notes else None,
        description=description.strip() if description else None,
        is_active=is_active,
        opening_hours=opening_hours,
        logo_uri=logo_uri.strip() if isinstance(logo_uri, str) and logo_uri.strip() else None,
        color=_normalize_color(color),
    )
    db.add(s)
    db.commit()
    db.refresh(s)
    return _supplier_detail(s)


def update_supplier(
    db: Session,
    supplier_id: UUID,
    organization_id: UUID,
    name: str | None = None,
    contact_person: str | None = None,
    email: str | None = None,
    phone: str | None = None,
    address: dict | None = None,
    notes: str | None = None,
    description: str | None = None,
    is_active: bool | None = None,
    opening_hours: dict | None = None,
    logo_uri: str | None = None,
    color: str | None = None,
) -> dict:
    s = (
        db.query(Supplier)
        .filter(Supplier.id == supplier_id, org_id_eq(Supplier.organization_id, organization_id))
        .first()
    )
    if not s:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Supplier not found")
    if name is not None:
        s.name = name.strip()
    if contact_person is not None:
        s.contact_person = contact_person.strip() or None
    if email is not None:
        s.email = email.strip() or None
    if phone is not None:
        s.phone = phone.strip() or None
    if notes is not None:
        s.notes = notes.strip() or None
    if description is not None:
        s.description = description.strip() or None
    if address is not None:
        s.address = address
    if is_active is not None:
        s.is_active = is_active
    if opening_hours is not None:
        s.opening_hours = opening_hours
    if logo_uri is not None:
        s.logo_uri = logo_uri.strip() if isinstance(logo_uri, str) and logo_uri.strip() else None
    if color is not None:
        s.color = _normalize_color(color)
    db.commit()
    db.refresh(s)
    return _supplier_detail(s)


def delete_supplier(db: Session, supplier_id: UUID, organization_id: UUID) -> None:
    s = (
        db.query(Supplier)
        .filter(Supplier.id == supplier_id, org_id_eq(Supplier.organization_id, organization_id))
        .first()
    )
    if not s:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Supplier not found")
    db.delete(s)
    db.commit()


def add_supplier_account(
    db: Session,
    supplier_id: UUID,
    organization_id: UUID,
    location_id: UUID | str,
    account_number: str | None = None,
    credit_terms: str | None = None,
    is_active: bool = True,
) -> dict:
    if organization_id is None:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="User has no organization context")

    supplier_id = supplier_id if isinstance(supplier_id, UUID) else UUID(str(supplier_id))
    # Keep location_id as string since database column is TEXT (matches locations.id = String(36))
    location_id_str = str(location_id) if location_id else None
    if not location_id_str:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Location is required")

    s = (
        db.query(Supplier)
        .filter(Supplier.id == supplier_id, org_id_eq(Supplier.organization_id, organization_id))
        .first()
    )
    if not s:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Supplier not found")

    loc = (
        db.query(Location)
        .filter(Location.id == location_id_str, org_id_eq(Location.organization_id, organization_id), Location.is_active == True)
        .first()
    )
    if not loc:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Location not found or not in your organization")

    existing = (
        db.query(SupplierAccount)
        .filter(
            SupplierAccount.supplier_id == supplier_id,
            SupplierAccount.organization_id == organization_id,
            SupplierAccount.location_id == location_id_str,
        )
        .first()
    )
    if existing:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Account for this location already exists")
    a = SupplierAccount(
        id=uuid4(),
        supplier_id=supplier_id,
        organization_id=organization_id,
        location_id=location_id_str,
        account_number=account_number.strip() if account_number else None,
        credit_terms=credit_terms.strip() if credit_terms else None,
        is_active=is_active,
    )
    db.add(a)
    db.commit()
    db.refresh(a)
    return _account_out(a)


def update_supplier_account(
    db: Session,
    supplier_id: UUID,
    account_id: UUID,
    organization_id: UUID,
    account_number: str | None = None,
    credit_terms: str | None = None,
    is_active: bool | None = None,
) -> dict:
    a = db.query(SupplierAccount).filter(SupplierAccount.id == account_id).first()
    if not a:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Account not found")
    if a.supplier_id != supplier_id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Account not found")
    supplier = db.query(Supplier).filter(Supplier.id == a.supplier_id).first()
    if not supplier or supplier.organization_id != organization_id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied")
    if account_number is not None:
        a.account_number = account_number.strip() or None
    if credit_terms is not None:
        a.credit_terms = credit_terms.strip() or None
    if is_active is not None:
        a.is_active = is_active
    db.commit()
    db.refresh(a)
    return _account_out(a)


def delete_supplier_account(
    db: Session,
    supplier_id: UUID,
    account_id: UUID,
    organization_id: UUID,
) -> None:
    # Find account by id first (no join) to avoid join/type issues with location_id etc.
    a = db.query(SupplierAccount).filter(SupplierAccount.id == account_id).first()
    if not a:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Account not found")
    if a.supplier_id != supplier_id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Account not found")
    supplier = db.query(Supplier).filter(Supplier.id == a.supplier_id).first()
    if not supplier or supplier.organization_id != organization_id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied")
    db.delete(a)
    db.commit()
