from uuid import UUID, uuid4

from sqlalchemy.orm import Session, joinedload
from sqlalchemy import or_, cast
from sqlalchemy.dialects.postgresql import UUID as PG_UUID
from fastapi import HTTPException, status

from app.core.security import hash_password
from app.db.utils import org_id_eq
from app.services.auth_service import send_verification_email
from app.models.user import User, UserOrganization
from app.models.organization import Organization
from app.models.role import Role
from app.models.location import Location
from app.models.user_location_assignment import UserLocationAssignment


def _user_list_item(user: User) -> dict:
    role = getattr(user, "role", None)
    org = getattr(user, "organization", None)
    return {
        "id": str(user.id),
        "email": getattr(user, "email", "") or "",
        "firstName": getattr(user, "first_name", "") or "",
        "lastName": getattr(user, "last_name", "") or "",
        "isActive": getattr(user, "is_active", True),
        "emailVerified": getattr(user, "email_verified", False),
        "organizationId": str(getattr(user, "organization_id", "")),
        "roleId": str(getattr(user, "role_id", "")),
        "createdAt": user.created_at.isoformat() if getattr(user, "created_at", None) else None,
        "role": {"id": str(role.id), "name": getattr(role, "name", ""), "description": getattr(role, "description", None)} if role and getattr(role, "id", None) else None,
        "organization": {"id": str(org.id), "name": getattr(org, "name", ""), "isActive": getattr(org, "is_active", True)} if org and getattr(org, "id", None) else None,
    }


def _assignment_user_eq(user_id: UUID):
    """Compare assignment.user_id safely when DB column may be TEXT or UUID."""
    return cast(UserLocationAssignment.user_id, PG_UUID) == user_id


def _assignment_location_eq(location_id: UUID):
    """Compare assignment.location_id safely when DB column may be TEXT or UUID."""
    return cast(UserLocationAssignment.location_id, PG_UUID) == location_id


def _get_user_assignments(db: Session, user_id: UUID) -> list[UserLocationAssignment]:
    return (
        db.query(UserLocationAssignment)
        .options(joinedload(UserLocationAssignment.location))
        .filter(_assignment_user_eq(user_id), UserLocationAssignment.is_active == True)
        .all()
    )


def _user_detail(user: User, assignments: list[UserLocationAssignment] | None = None) -> dict:
    assignment_items = []
    for a in assignments or []:
        try:
            if not getattr(a, "is_active", True):
                continue
            loc_id = getattr(a, "location_id", None)
            assignment_items.append({
                "id": str(getattr(a, "id", "")),
                "locationId": str(loc_id) if loc_id else "",
                "assignedAt": a.assigned_at.isoformat() if getattr(a, "assigned_at", None) else None,
                "locationName": None,
            })
        except Exception:
            continue
    role = getattr(user, "role", None)
    org = getattr(user, "organization", None)
    return {
        "id": str(user.id),
        "email": getattr(user, "email", "") or "",
        "firstName": getattr(user, "first_name", "") or "",
        "lastName": getattr(user, "last_name", "") or "",
        "phone": getattr(user, "phone", None),
        "isActive": getattr(user, "is_active", True),
        "emailVerified": getattr(user, "email_verified", False),
        "organizationId": str(getattr(user, "organization_id", "")),
        "roleId": str(getattr(user, "role_id", "")),
        "createdAt": user.created_at.isoformat() if getattr(user, "created_at", None) else None,
        "updatedAt": user.updated_at.isoformat() if getattr(user, "updated_at", None) else None,
        "lastLoginAt": user.last_login_at.isoformat() if getattr(user, "last_login_at", None) else None,
        "role": {"id": str(role.id), "name": getattr(role, "name", ""), "description": getattr(role, "description", None)} if role and getattr(role, "id", None) else None,
        "organization": {"id": str(org.id), "name": getattr(org, "name", ""), "isActive": getattr(org, "is_active", True)} if org and getattr(org, "id", None) else None,
        "locationAssignments": assignment_items,
    }


def list_users(
    db: Session,
    organization_id: UUID | None,
    search: str | None = None,
    role_name: str | None = None,
    include_inactive: bool = False,
    page: int = 1,
    limit: int = 25,
) -> dict:
    limit = min(max(limit, 1), 100)
    offset = (page - 1) * limit

    q = db.query(User).options(joinedload(User.organization), joinedload(User.role))
    if organization_id is not None:
        q = q.filter(org_id_eq(User.organization_id, organization_id))
    if not include_inactive:
        q = q.filter(User.is_active == True)
    if search:
        s = f"%{search}%"
        q = q.filter(
            or_(
                User.email.ilike(s),
                User.first_name.ilike(s),
                User.last_name.ilike(s),
            )
        )
    if role_name:
        q = q.join(Role).filter(Role.name == role_name)

    total = q.count()
    users = q.order_by(User.created_at.desc()).offset(offset).limit(limit).all()

    return {
        "users": [_user_list_item(u) for u in users],
        "pagination": {
            "page": page,
            "limit": limit,
            "total": total,
            "pages": (total + limit - 1) // limit if limit else 0,
        },
    }


def get_user(db: Session, user_id: UUID, organization_id: UUID | None) -> dict:
    q = db.query(User).options(joinedload(User.organization), joinedload(User.role)).filter(User.id == user_id)
    if organization_id is not None:
        q = q.filter(org_id_eq(User.organization_id, organization_id))
    user = q.first()
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")
    assignments = _get_user_assignments(db, user_id)
    return _user_detail(user, assignments)


def create_user(
    db: Session,
    email: str,
    password: str,
    first_name: str,
    last_name: str,
    organization_id: UUID,
    role_id: UUID,
    assigned_by: UUID,
    location_ids: list[UUID] | None = None,
    phone: str | None = None,
) -> dict:
    email = email.lower().strip()
    existing = db.query(User).filter(User.email == email).first()
    if existing:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Email already exists")
    org = db.query(Organization).filter(Organization.id == organization_id).first()
    if not org:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Organization not found")
    role = db.query(Role).filter(Role.id == role_id).first()
    if not role:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Role not found")

    user = User(
        id=uuid4(),
        email=email,
        password_hash=hash_password(password),
        first_name=first_name.strip(),
        last_name=last_name.strip(),
        phone=phone,
        organization_id=organization_id,
        role_id=role_id,
        is_active=True,
        email_verified=False,
    )
    db.add(user)
    db.flush()

    if location_ids:
        for loc_id in location_ids:
            loc = db.query(Location).filter(Location.id == loc_id, org_id_eq(Location.organization_id, organization_id)).first()
            if loc:
                a = UserLocationAssignment(
                    id=uuid4(),
                    user_id=user.id,
                    location_id=loc_id,
                    assigned_by=assigned_by,
                    is_active=True,
                )
                db.add(a)
    db.commit()
    db.refresh(user)
    user = (
        db.query(User)
        .options(joinedload(User.organization), joinedload(User.role))
        .filter(User.id == user.id)
        .first()
    )
    assignments = _get_user_assignments(db, user.id)
    try:
        send_verification_email(db, user)
    except Exception:
        pass
    return _user_detail(user, assignments)


def update_user(
    db: Session,
    user_id: UUID,
    organization_id: UUID | None,
    assigned_by: UUID,
    first_name: str | None = None,
    last_name: str | None = None,
    phone: str | None = None,
    is_active: bool | None = None,
    role_id: UUID | None = None,
    organization_id_new: UUID | None = None,
    location_ids: list[UUID] | None = None,
) -> dict:
    q = db.query(User).options(joinedload(User.organization), joinedload(User.role)).filter(User.id == user_id)
    if organization_id is not None:
        q = q.filter(org_id_eq(User.organization_id, organization_id))
    user = q.first()
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")
    # Use user's org for location validation when caller passes None (super admin);
    # when changing org, use new org for new location assignments
    loc_org_id = organization_id if organization_id is not None else user.organization_id
    if organization_id_new is not None:
        loc_org_id = organization_id_new

    # Change organization: update User, UserOrganization, and revoke old-org location access
    if organization_id_new is not None:
        new_org = db.query(Organization).filter(Organization.id == organization_id_new).first()
        if not new_org:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Target organization not found")
        old_org_id = user.organization_id
        user.organization_id = organization_id_new

        # Deactivate UserOrganization for old org
        if old_org_id is not None:
            (
                db.query(UserOrganization)
                .filter(
                    UserOrganization.user_id == user_id,
                    org_id_eq(UserOrganization.organization_id, old_org_id),
                )
                .update({UserOrganization.is_active: False}, synchronize_session=False)
            )

        # Add or activate UserOrganization for new org
        existing_uo = (
            db.query(UserOrganization)
            .filter(
                UserOrganization.user_id == user_id,
                org_id_eq(UserOrganization.organization_id, organization_id_new),
            )
            .first()
        )
        if existing_uo:
            existing_uo.is_active = True
        else:
            uo = UserOrganization(
                id=uuid4(),
                user_id=user.id,
                organization_id=organization_id_new,
                role_id=user.role_id,
                is_active=True,
            )
            db.add(uo)

        # Revoke location assignments for locations in the OLD org
        if old_org_id is not None:
            old_loc_ids = [
                r[0] for r in
                db.query(Location.id).filter(org_id_eq(Location.organization_id, old_org_id)).all()
            ]
            if old_loc_ids:
                db.query(UserLocationAssignment).filter(
                    _assignment_user_eq(user_id),
                    UserLocationAssignment.location_id.in_(old_loc_ids),
                ).update({UserLocationAssignment.is_active: False}, synchronize_session=False)

    if first_name is not None:
        user.first_name = first_name.strip()
    if last_name is not None:
        user.last_name = last_name.strip()
    if phone is not None:
        user.phone = phone
    if is_active is not None:
        user.is_active = is_active
    if role_id is not None:
        role = db.query(Role).filter(Role.id == role_id).first()
        if not role:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Role not found")
        user.role_id = role_id

    if location_ids is not None:
        (
            db.query(UserLocationAssignment)
            .filter(_assignment_user_eq(user_id), UserLocationAssignment.is_active == True)
            .update({UserLocationAssignment.is_active: False}, synchronize_session=False)
        )
        for loc_id in location_ids:
            loc = db.query(Location).filter(Location.id == loc_id, org_id_eq(Location.organization_id, loc_org_id)).first()
            if loc:
                existing = db.query(UserLocationAssignment).filter(
                    _assignment_user_eq(user_id),
                    _assignment_location_eq(loc_id),
                ).first()
                if existing:
                    existing.is_active = True
                else:
                    a = UserLocationAssignment(
                        id=uuid4(),
                        user_id=user.id,
                        location_id=loc_id,
                        assigned_by=assigned_by,
                        is_active=True,
                    )
                    db.add(a)

    db.commit()
    db.refresh(user)
    user = (
        db.query(User)
        .options(joinedload(User.organization), joinedload(User.role))
        .filter(User.id == user_id)
        .first()
    )
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")
    assignments = _get_user_assignments(db, user_id)
    return _user_detail(user, assignments)


def list_roles(db: Session, organization_id: UUID) -> list[dict]:
    roles = (
        db.query(Role)
        .filter(
            or_(
                org_id_eq(Role.organization_id, organization_id),
                Role.organization_id.is_(None),
            )
        )
        .all()
    )
    return [{"id": str(r.id), "name": r.name, "description": r.description} for r in roles]


def delete_user(db: Session, user_id: UUID, organization_id: UUID | None) -> None:
    """Soft-delete user (set is_active=False). Super admin can delete any user."""
    q = db.query(User).filter(User.id == user_id)
    if organization_id is not None:
        q = q.filter(org_id_eq(User.organization_id, organization_id))
    user = q.first()
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")
    user.is_active = False
    db.commit()


def list_locations(db: Session, organization_id: UUID) -> list[dict]:
    locs = db.query(Location).filter(org_id_eq(Location.organization_id, organization_id), Location.is_active == True).all()
    out = []
    for l in locs:
        addr = getattr(l, "address", None)
        if not isinstance(addr, dict):
            addr = {} if addr is None else {"value": str(addr)}
        out.append({
            "id": str(l.id),
            "name": l.name,
            "address": addr,
            "isActive": l.is_active,
            "organizationId": str(l.organization_id),
        })
    return out
