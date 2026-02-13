from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.config import get_settings
from app.core.deps import CurrentUser, DbSession
from app.models.organization import Organization
from app.models.user import User

router = APIRouter(prefix="/admin", tags=["admin"])


def _is_super_user(user) -> bool:
    if not user or not user.email:
        return False
    return user.email.lower().strip() == get_settings().super_user_email.lower().strip()


def _org_to_item(o: Organization) -> dict:
    return {"id": str(o.id), "name": o.name, "domain": o.domain, "isActive": o.is_active}


class OrganizationUpdateBody(BaseModel):
    name: str | None = None
    domain: str | None = None
    isActive: bool | None = None


@router.get("/organizations")
def list_organizations(db: DbSession, current_user: CurrentUser):
    """List all organizations. Super user only."""
    if not _is_super_user(current_user):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Super user access required")
    orgs = db.query(Organization).order_by(Organization.name).all()
    return [_org_to_item(o) for o in orgs]


@router.get("/organizations/{organization_id}")
def get_organization(
    organization_id: UUID,
    db: DbSession,
    current_user: CurrentUser,
):
    """Get one organization. Super user only."""
    if not _is_super_user(current_user):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Super user access required")
    org = db.query(Organization).filter(Organization.id == organization_id).first()
    if not org:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Organization not found")
    return _org_to_item(org)


@router.put("/organizations/{organization_id}")
def update_organization(
    organization_id: UUID,
    body: OrganizationUpdateBody,
    db: DbSession,
    current_user: CurrentUser,
):
    """Update organization. Super user only."""
    if not _is_super_user(current_user):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Super user access required")
    org = db.query(Organization).filter(Organization.id == organization_id).first()
    if not org:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Organization not found")
    if body.name is not None:
        name_clean = (body.name or "").strip()
        if name_clean:
            existing = db.query(Organization).filter(
                Organization.name == name_clean,
                Organization.id != organization_id,
            ).first()
            if existing:
                raise HTTPException(
                    status_code=status.HTTP_409_CONFLICT,
                    detail="An organization with this name already exists",
                )
            org.name = name_clean
    if body.domain is not None:
        org.domain = (body.domain or "").strip() or None
    if body.isActive is not None:
        org.is_active = body.isActive
    db.commit()
    db.refresh(org)
    return _org_to_item(org)


@router.delete("/organizations/{organization_id}")
def delete_organization(
    organization_id: UUID,
    db: DbSession,
    current_user: CurrentUser,
):
    """Deactivate organization (soft delete). Super user only."""
    if not _is_super_user(current_user):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Super user access required")
    org = db.query(Organization).filter(Organization.id == organization_id).first()
    if not org:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Organization not found")
    org.is_active = False
    db.commit()
    return {"ok": True, "message": "Organization deactivated"}
