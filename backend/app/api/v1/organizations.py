"""Organizations API for authenticated users - list, create, and update organizations."""

from uuid import UUID, uuid4

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.config import get_settings
from app.core.deps import CurrentUser, DbSession
from app.models.organization import Organization
from app.models.role import Role
from app.models.user import UserOrganization

router = APIRouter(prefix="/organizations", tags=["organizations"])


def _is_super_user(user) -> bool:
    if not user or not user.email:
        return False
    return user.email.lower().strip() == get_settings().super_user_email.lower().strip()


class OrganizationCreateBody(BaseModel):
    name: str
    type: str | None = None  # optional: Restaurant, Catering, etc. - stored in settings


class OrganizationUpdateBody(BaseModel):
    name: str | None = None
    type: str | None = None  # stored in settings
    domain: str | None = None  # country/region - legacy field


def _org_to_item(org: Organization, settings: dict | None = None) -> dict:
    s = settings if settings is not None else (org.settings if isinstance(org.settings, dict) else {})
    return {
        "id": str(org.id),
        "name": org.name,
        "domain": org.domain,
        "type": s.get("type") or s.get("organization_type") or "Restaurant",
        "isActive": org.is_active,
        "created_at": org.created_at.isoformat() if org.created_at else None,
    }


def _collect_user_org_ids(db: Session, user) -> list:
    """Return all organization IDs the user belongs to (user_organizations + legacy organization_id)."""
    ids = []
    seen = set()
    for uo in user.user_organizations or []:
        if uo.is_active and uo.organization_id and str(uo.organization_id) not in seen:
            ids.append(uo.organization_id)
            seen.add(str(uo.organization_id))
    if user.organization_id and str(user.organization_id) not in seen:
        ids.append(user.organization_id)
        seen.add(str(user.organization_id))
    return ids


@router.get("")
def list_organizations(db: DbSession, current_user: CurrentUser):
    """List organizations. Super users see all; others see only orgs they belong to."""
    if _is_super_user(current_user):
        orgs = db.query(Organization).filter(Organization.is_active == True).order_by(Organization.name).all()
        return [_org_to_item(o) for o in orgs]

    org_ids = _collect_user_org_ids(db, current_user)
    if not org_ids:
        return []

    orgs = db.query(Organization).filter(Organization.id.in_(org_ids), Organization.is_active == True).all()
    return [_org_to_item(o) for o in orgs]


@router.post("", status_code=status.HTTP_201_CREATED)
def create_organization(
    body: OrganizationCreateBody,
    db: DbSession,
    current_user: CurrentUser,
):
    """Create a new organization. Super admin only."""
    if not _is_super_user(current_user):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only super admins can create organizations",
        )
    name = (body.name or "").strip()
    if not name:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Organization name is required")

    existing = db.query(Organization).filter(Organization.name.ilike(name)).first()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Organization name already exists",
        )

    org_id = uuid4()
    settings = {}
    if body.type and body.type.strip():
        settings["type"] = body.type.strip()
        settings["organization_type"] = body.type.strip()

    org = Organization(
        id=org_id,
        name=name,
        is_active=True,
        settings=settings or None,
        created_by=current_user.id,
    )
    db.add(org)
    db.flush()

    # Use existing system "admin" role to avoid roles.name unique constraint.
    # DB has UNIQUE(name) so we cannot create new "organization_admin" per org.
    admin_role = (
        db.query(Role)
        .filter(
            Role.name.in_(["admin", "organization_admin"]),
            Role.organization_id.is_(None),
        )
        .first()
    )
    if not admin_role:
        admin_role = db.query(Role).filter(Role.name == "admin").first()
    if not admin_role:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="No admin role found. Run backend/migrations/007_default_system_roles.sql",
        )
    role_id = admin_role.id

    user_org_id = uuid4()
    user_org = UserOrganization(
        id=user_org_id,
        user_id=current_user.id,
        organization_id=org_id,
        role_id=role_id,
        is_active=True,
    )
    db.add(user_org)

    # Do NOT overwrite current_user.organization_id - that would remove the user from
    # their existing org and make it look like the old org was renamed. Add the new org
    # via UserOrganization so both appear in the list.
    db.commit()
    db.refresh(org)

    return _org_to_item(org, org.settings)


def _user_can_access_org(db: Session, user, org_id: UUID) -> bool:
    """Check if user belongs to the organization."""
    org_ids = _collect_user_org_ids(db, user)
    return org_id in org_ids


@router.put("/{organization_id}")
def update_organization(
    organization_id: UUID,
    body: OrganizationUpdateBody,
    db: DbSession,
    current_user: CurrentUser,
):
    """Update an organization. Super admin can update any org; others must belong to it."""
    if not _is_super_user(current_user) and not _user_can_access_org(db, current_user, organization_id):
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Organization not found")

    org = db.query(Organization).filter(Organization.id == organization_id).first()
    if not org or not org.is_active:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Organization not found")

    if body.name is not None:
        if not _is_super_user(current_user):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Only super admins can change organization name",
            )
        name = (body.name or "").strip()
        if not name:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Organization name cannot be empty")
        # Skip duplicate check when name is unchanged (saves without editing name)
        current_name = (org.name or "").strip()
        if current_name.lower() != name.lower():
            existing = db.query(Organization).filter(Organization.name.ilike(name), Organization.id != organization_id).first()
            if existing:
                raise HTTPException(
                    status_code=status.HTTP_409_CONFLICT,
                    detail="Organization name already exists",
                )
            org.name = name

    if body.domain is not None:
        org.domain = (body.domain or "").strip() or None

    if body.type is not None:
        settings = dict(org.settings) if isinstance(org.settings, dict) else {}
        type_val = (body.type or "").strip()
        if type_val:
            settings["type"] = type_val
            settings["organization_type"] = type_val
        else:
            settings.pop("type", None)
            settings.pop("organization_type", None)
        org.settings = settings if settings else None

    db.commit()
    db.refresh(org)
    return _org_to_item(org, org.settings)
