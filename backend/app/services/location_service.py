import logging
from uuid import UUID, uuid4

from sqlalchemy import cast, insert, String
from sqlalchemy.dialects.postgresql import UUID as PG_UUID
from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError

from app.config import get_settings
from app.data.vat_rates import get_tax_region_and_vat
from app.models.location import Location
from fastapi import HTTPException, status


def _org_id_eq(organization_id: UUID):
    """Compare organization_id so it works when DB column is TEXT or UUID."""
    return cast(Location.organization_id, PG_UUID) == organization_id


def _location_id_eq(location_id: UUID):
    """Compare location id (Location.id is String for TEXT column compatibility)."""
    return Location.id == str(location_id)


def _location_id_ne(location_id: UUID):
    """Compare location id for inequality."""
    return Location.id != str(location_id)


DUPLICATE_NAME_MSG = "A location with this name already exists for this organization."

logger = logging.getLogger(__name__)


def _location_out(l: Location) -> dict:
    settings = l.settings if isinstance(l.settings, dict) else {}
    addr = l.address if isinstance(l.address, dict) else {}
    country = (addr.get("country") or "").strip().upper()[:2] or None
    tax_region, vat_rate = get_tax_region_and_vat(country) if country else (None, None)
    return {
        "id": str(l.id),
        "name": l.name,
        "address": l.address or {},
        "settings": settings,
        "phone": settings.get("phone"),
        "email": settings.get("email"),
        "tax_region": tax_region,
        "vat_rate": vat_rate or None,
        "isActive": l.is_active,
        "organizationId": str(l.organization_id),
    }


def list_locations(db: Session, organization_id: UUID, include_inactive: bool = False) -> list[dict]:
    try:
        q = db.query(Location).filter(_org_id_eq(organization_id))
        if not include_inactive:
            q = q.filter(Location.is_active == True)
        locs = q.all()
    except Exception as e:
        logger.exception("list_locations query failed: %s", e)
        return []
    out = []
    for l in locs:
        try:
            out.append(_location_out(l))
        except Exception as e:
            logger.warning("_location_out failed for location %s: %s", getattr(l, "id", "?"), e)
    return out


def get_location(db: Session, location_id: UUID, organization_id: UUID) -> dict:
    loc = (
        db.query(Location)
        .filter(_location_id_eq(location_id), _org_id_eq(organization_id))
        .first()
    )
    if not loc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Location not found")
    return _location_out(loc)


def get_location_any_org(db: Session, location_id: UUID) -> dict:
    """Fetch location by ID without org scope (super user)."""
    loc = db.query(Location).filter(_location_id_eq(location_id)).first()
    if not loc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Location not found")
    return _location_out(loc)


def _normalize_address(address: dict | str) -> dict:
    """Ensure address is a JSON-serializable dict."""
    if isinstance(address, dict):
        return {str(k): (v if isinstance(v, (str, int, float, bool, type(None))) else str(v)) for k, v in address.items()}
    return {"raw": str(address)}


def _is_duplicate_name_constraint(e: IntegrityError) -> bool:
    """True if the error is the unique constraint on (name, organization_id)."""
    if not e.orig:
        return "locations_name_organization_id_key" in str(e)
    if getattr(e.orig, "pgcode", None) != "23505":
        return False
    constraint = getattr(getattr(e.orig, "diag", None), "constraint_name", None)
    return constraint == "locations_name_organization_id_key" or "locations_name_organization_id_key" in str(e.orig)


def _create_location_minimal(
    db: Session,
    loc_id: UUID,
    name_clean: str,
    addr: dict,
    organization_id: UUID,
) -> dict | None:
    """Insert location with only core columns (no created_by, created_at, updated_at, settings)."""
    try:
        stmt = insert(Location).values(
            id=str(loc_id),
            name=name_clean,
            address=addr,
            organization_id=organization_id,
            is_active=True,
        )
        db.execute(stmt)
        db.commit()
        loc = db.query(Location).filter(_location_id_eq(loc_id)).first()
        return _location_out(loc) if loc else None
    except IntegrityError as e:
        db.rollback()
        if _is_duplicate_name_constraint(e):
            raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail=DUPLICATE_NAME_MSG)
        logger.warning("_create_location_minimal IntegrityError: %s", e)
        return None
    except Exception as e:
        logger.warning("_create_location_minimal failed: %s", e)
        db.rollback()
        return None


def create_location(
    db: Session,
    organization_id: UUID,
    created_by: UUID,
    name: str,
    address: dict | str,
    user_ids: list[UUID] = None,
) -> dict:
    addr = _normalize_address(address)
    name_clean = (name or "").strip()
    existing = (
        db.query(Location)
        .filter(_org_id_eq(organization_id), Location.name == name_clean)
        .first()
    )
    if existing:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=DUPLICATE_NAME_MSG,
        )
    loc_id = uuid4()
    try:
        loc = Location(
            id=str(loc_id),
            name=name_clean,
            address=addr,
            organization_id=organization_id,
            created_by=created_by,
            is_active=True,
        )
        db.add(loc)
        db.commit()
        db.refresh(loc)
        
        # Create user assignments if provided
        if user_ids:
            from app.models.user_location_assignment import UserLocationAssignment
            for user_id in user_ids:
                assignment = UserLocationAssignment(
                    id=uuid4(),
                    user_id=user_id,
                    location_id=loc_id,
                    assigned_by=created_by,
                    is_active=True,
                )
                db.add(assignment)
            db.commit()
        
        return _location_out(loc)
    except HTTPException:
        raise
    except IntegrityError as e:
        db.rollback()
        if _is_duplicate_name_constraint(e):
            raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail=DUPLICATE_NAME_MSG)
        logger.exception("create_location IntegrityError: %s", e)
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail="Failed to create location")
    except Exception as e:
        logger.warning("create_location full insert failed, trying minimal: %s", e)
        db.rollback()
        result = _create_location_minimal(db, loc_id, name_clean, addr, organization_id)
        if result is not None:
            return result
        logger.exception("create_location failed: %s", e)
        detail = "Failed to create location"
        if get_settings().env == "development":
            detail = f"{detail}: {e!s}"
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=detail)


def update_location(
    db: Session,
    location_id: UUID,
    organization_id: UUID,
    name: str | None = None,
    address: dict | str | None = None,
    settings: dict | None = None,
    phone: str | None = None,
    email: str | None = None,
    is_active: bool | None = None,
) -> dict:
    loc = (
        db.query(Location)
        .filter(_location_id_eq(location_id), _org_id_eq(organization_id))
        .first()
    )
    if not loc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Location not found")
    if name is not None:
        name_stripped = name.strip()
        existing = (
            db.query(Location)
            .filter(
                _org_id_eq(organization_id),
                Location.name == name_stripped,
                _location_id_ne(location_id),
            )
            .first()
        )
        if existing:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail=DUPLICATE_NAME_MSG,
            )
        loc.name = name_stripped
    if address is not None:
        new_addr = address if isinstance(address, dict) else {"raw": str(address)}
        existing_addr = loc.address if isinstance(loc.address, dict) else {}
        loc.address = {**existing_addr, **_normalize_address(new_addr)}
    if settings is not None:
        existing_settings = loc.settings if isinstance(loc.settings, dict) else {}
        loc.settings = {**existing_settings, **settings}
    if phone is not None:
        s = loc.settings if isinstance(loc.settings, dict) else {}
        loc.settings = {**s, "phone": phone.strip() or None}
    if email is not None:
        s = loc.settings if isinstance(loc.settings, dict) else {}
        loc.settings = {**s, "email": email.strip() or None}
    if is_active is not None:
        loc.is_active = is_active
    db.commit()
    # Avoid db.refresh() - it re-queries by pk and can fail when locations.id is TEXT
    return _location_out(loc)


def delete_location(db: Session, location_id: UUID, organization_id: UUID) -> None:
    loc = (
        db.query(Location)
        .filter(_location_id_eq(location_id), _org_id_eq(organization_id))
        .first()
    )
    if not loc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Location not found")
    db.delete(loc)
    db.commit()


def update_location_any_org(
    db: Session,
    location_id: UUID,
    name: str | None = None,
    address: dict | str | None = None,
    settings: dict | None = None,
    phone: str | None = None,
    email: str | None = None,
    is_active: bool | None = None,
) -> dict:
    """Update location without org scope (super user)."""
    loc = db.query(Location).filter(_location_id_eq(location_id)).first()
    if not loc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Location not found")
    org_id = loc.organization_id
    if name is not None:
        name_stripped = name.strip()
        existing = (
            db.query(Location)
            .filter(
                _org_id_eq(org_id),
                Location.name == name_stripped,
                _location_id_ne(location_id),
            )
            .first()
        )
        if existing:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail=DUPLICATE_NAME_MSG,
            )
        loc.name = name_stripped
    if address is not None:
        new_addr = address if isinstance(address, dict) else {"raw": str(address)}
        existing_addr = loc.address if isinstance(loc.address, dict) else {}
        loc.address = {**existing_addr, **_normalize_address(new_addr)}
    if settings is not None:
        existing_settings = loc.settings if isinstance(loc.settings, dict) else {}
        loc.settings = {**existing_settings, **settings}
    if phone is not None:
        s = loc.settings if isinstance(loc.settings, dict) else {}
        loc.settings = {**s, "phone": phone.strip() or None}
    if email is not None:
        s = loc.settings if isinstance(loc.settings, dict) else {}
        loc.settings = {**s, "email": email.strip() or None}
    if is_active is not None:
        loc.is_active = is_active
    db.commit()
    # Avoid db.refresh() - it re-queries by pk and can fail when locations.id is TEXT
    return _location_out(loc)


def delete_location_any_org(db: Session, location_id: UUID) -> None:
    """Delete location without org scope (super user)."""
    loc = db.query(Location).filter(_location_id_eq(location_id)).first()
    if not loc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Location not found")
    db.delete(loc)
    db.commit()


# =============================================================================
# LOCATION USER MANAGEMENT
# =============================================================================

def list_location_users(db: Session, location_id: UUID) -> list[dict]:
    """List all users assigned to a location with user details."""
    from app.models.user_location_assignment import UserLocationAssignment
    from app.models.user import User
    from app.models.role import Role
    
    assignments = (
        db.query(UserLocationAssignment, User, Role)
        .join(User, UserLocationAssignment.user_id == cast(User.id, String))
        .outerjoin(Role, User.role_id == Role.id)
        .filter(UserLocationAssignment.location_id == str(location_id))
        .filter(UserLocationAssignment.is_active == True)
        .all()
    )
    
    result = []
    for assignment, user, role in assignments:
        result.append({
            "id": str(assignment.id),
            "user_id": str(user.id),
            "location_id": str(assignment.location_id),
            "is_active": assignment.is_active,
            "assigned_at": assignment.assigned_at.isoformat() if assignment.assigned_at else None,
            "assigned_by": str(assignment.assigned_by) if assignment.assigned_by else None,
            "user_name": f"{user.first_name} {user.last_name}",
            "user_email": user.email,
            "user_role": role.name if role else None,
        })
    
    return result


def assign_user_to_location(
    db: Session,
    location_id: UUID,
    user_id: UUID,
    assigned_by: UUID
) -> dict:
    """Assign a user to a location."""
    from app.models.user_location_assignment import UserLocationAssignment
    from app.models.user import User
    from sqlalchemy import cast
    from sqlalchemy.dialects.postgresql import UUID as PG_UUID
    
    # Check if user exists - cast UUID to string for comparison
    user = db.query(User).filter(cast(User.id, String) == str(user_id)).first()
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")
    
    # Check if assignment already exists
    existing = (
        db.query(UserLocationAssignment)
        .filter(
            UserLocationAssignment.user_id == str(user_id),
            UserLocationAssignment.location_id == str(location_id)
        )
        .first()
    )
    
    if existing:
        if existing.is_active:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="User is already assigned to this location"
            )
        # Reactivate existing assignment
        existing.is_active = True
        existing.assigned_by = assigned_by
        db.commit()
        db.refresh(existing)
        return {
            "id": str(existing.id),
            "user_id": str(existing.user_id),
            "location_id": str(existing.location_id),
            "is_active": existing.is_active,
            "assigned_at": existing.assigned_at.isoformat() if existing.assigned_at else None,
            "assigned_by": str(existing.assigned_by) if existing.assigned_by else None,
            "user_name": f"{user.first_name} {user.last_name}",
            "user_email": user.email,
        }
    
    # Create new assignment
    assignment = UserLocationAssignment(
        id=uuid4(),
        user_id=str(user_id),
        location_id=str(location_id),
        assigned_by=str(assigned_by),
        is_active=True,
    )
    db.add(assignment)
    db.commit()
    db.refresh(assignment)
    
    return {
        "id": str(assignment.id),
        "user_id": str(assignment.user_id),
        "location_id": str(assignment.location_id),
        "is_active": assignment.is_active,
        "assigned_at": assignment.assigned_at.isoformat() if assignment.assigned_at else None,
        "assigned_by": str(assignment.assigned_by) if assignment.assigned_by else None,
        "user_name": f"{user.first_name} {user.last_name}",
        "user_email": user.email,
    }


def remove_user_from_location(db: Session, location_id: UUID, user_id: UUID) -> None:
    """Remove a user from a location (soft delete)."""
    from app.models.user_location_assignment import UserLocationAssignment
    
    assignment = (
        db.query(UserLocationAssignment)
        .filter(
            UserLocationAssignment.user_id == str(user_id),
            UserLocationAssignment.location_id == str(location_id),
            UserLocationAssignment.is_active == True
        )
        .first()
    )
    
    if not assignment:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User assignment not found for this location"
        )
    
    assignment.is_active = False
    db.commit()


# =============================================================================
# LOCATION SUPPLIER MANAGEMENT
# =============================================================================

def list_location_suppliers(db: Session, location_id: UUID) -> list[dict]:
    """List all suppliers available at a location."""
    from app.models.supplier import Supplier, SupplierAccount
    
    accounts = (
        db.query(SupplierAccount, Supplier)
        .join(Supplier, SupplierAccount.supplier_id == Supplier.id)
        .filter(SupplierAccount.location_id == str(location_id))
        .filter(SupplierAccount.is_active == True)
        .all()
    )
    
    result = []
    for account, supplier in accounts:
        result.append({
            "id": str(account.id),
            "supplier_id": str(supplier.id),
            "location_id": str(account.location_id),
            "account_number": account.account_number,
            "is_active": account.is_active,
            "created_at": account.created_at.isoformat() if account.created_at else None,
            "supplier_name": supplier.name,
            "supplier_contact": supplier.contact_person,
        })
    
    return result


def add_supplier_to_location(
    db: Session,
    location_id: UUID,
    supplier_id: UUID,
    created_by: UUID
) -> dict:
    """Add a supplier to a location by creating a supplier account."""
    from app.models.supplier import Supplier, SupplierAccount
    from app.models.location import Location
    
    # Check if supplier exists
    supplier = db.query(Supplier).filter(Supplier.id == str(supplier_id)).first()
    if not supplier:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Supplier not found")
    
    # Get location to determine organization
    location = db.query(Location).filter(Location.id == str(location_id)).first()
    if not location:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Location not found")
    
    # Check if account already exists
    existing = (
        db.query(SupplierAccount)
        .filter(
            SupplierAccount.supplier_id == str(supplier_id),
            SupplierAccount.location_id == str(location_id)
        )
        .first()
    )
    
    if existing:
        if existing.is_active:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="Supplier is already available at this location"
            )
        # Reactivate existing account
        existing.is_active = True
        db.commit()
        db.refresh(existing)
        return {
            "id": str(existing.id),
            "supplier_id": str(existing.supplier_id),
            "location_id": str(existing.location_id),
            "account_number": existing.account_number,
            "is_active": existing.is_active,
            "created_at": existing.created_at.isoformat() if existing.created_at else None,
            "supplier_name": supplier.name,
            "supplier_contact": supplier.contact_person,
        }
    
    # Create new supplier account for this location
    account = SupplierAccount(
        id=uuid4(),
        supplier_id=supplier_id,
        location_id=location_id,
        organization_id=location.organization_id,
        account_number=None,
        is_active=True,
    )
    db.add(account)
    db.commit()
    db.refresh(account)
    
    return {
        "id": str(account.id),
        "supplier_id": str(account.supplier_id),
        "location_id": str(account.location_id),
        "account_number": account.account_number,
        "is_active": account.is_active,
        "created_at": account.created_at.isoformat() if account.created_at else None,
        "supplier_name": supplier.name,
        "supplier_contact": supplier.contact_person,
    }


def remove_supplier_from_location(db: Session, location_id: UUID, supplier_id: UUID) -> None:
    """Remove a supplier from a location (deactivate the supplier account)."""
    from app.models.supplier import SupplierAccount
    
    account = (
        db.query(SupplierAccount)
        .filter(
            SupplierAccount.supplier_id == str(supplier_id),
            SupplierAccount.location_id == str(location_id),
            SupplierAccount.is_active == True
        )
        .first()
    )
    
    if not account:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Supplier account not found for this location"
        )
    
    account.is_active = False
    db.commit()
