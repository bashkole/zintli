import logging
from uuid import UUID, uuid4

from sqlalchemy import cast, insert
from sqlalchemy.dialects.postgresql import UUID as PG_UUID
from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError

from app.config import get_settings
from app.models.location import Location
from fastapi import HTTPException, status


def _org_id_eq(organization_id: UUID):
    """Compare organization_id so it works when DB column is TEXT or UUID."""
    return cast(Location.organization_id, PG_UUID) == organization_id

DUPLICATE_NAME_MSG = "A location with this name already exists for this organization."

logger = logging.getLogger(__name__)


def _location_out(l: Location) -> dict:
    return {
        "id": str(l.id),
        "name": l.name,
        "address": l.address or {},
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
        .filter(Location.id == location_id, _org_id_eq(organization_id))
        .first()
    )
    if not loc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Location not found")
    return {
        "id": str(loc.id),
        "name": loc.name,
        "address": loc.address or {},
        "isActive": loc.is_active,
        "organizationId": str(loc.organization_id),
    }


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
            id=loc_id,
            name=name_clean,
            address=addr,
            organization_id=organization_id,
            is_active=True,
        )
        db.execute(stmt)
        db.commit()
        loc = db.query(Location).filter(Location.id == loc_id).first()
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
            id=loc_id,
            name=name_clean,
            address=addr,
            organization_id=organization_id,
            created_by=created_by,
            is_active=True,
        )
        db.add(loc)
        db.commit()
        db.refresh(loc)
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
    is_active: bool | None = None,
) -> dict:
    loc = (
        db.query(Location)
        .filter(Location.id == location_id, _org_id_eq(organization_id))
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
                Location.id != location_id,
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
        loc.address = address if isinstance(address, dict) else {"raw": str(address)}
    if is_active is not None:
        loc.is_active = is_active
    db.commit()
    db.refresh(loc)
    return {
        "id": str(loc.id),
        "name": loc.name,
        "address": loc.address or {},
        "isActive": loc.is_active,
        "organizationId": str(loc.organization_id),
    }


def delete_location(db: Session, location_id: UUID, organization_id: UUID) -> None:
    loc = (
        db.query(Location)
        .filter(Location.id == location_id, _org_id_eq(organization_id))
        .first()
    )
    if not loc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Location not found")
    db.delete(loc)
    db.commit()
