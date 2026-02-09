from uuid import UUID, uuid4

from sqlalchemy.orm import Session, joinedload
from sqlalchemy import or_
from fastapi import HTTPException, status

from app.core.security import hash_password
from app.models.user import User
from app.models.organization import Organization
from app.models.role import Role
from app.models.location import Location
from app.models.user_location_assignment import UserLocationAssignment


def _user_list_item(user: User) -> dict:
    return {
        "id": str(user.id),
        "email": user.email,
        "firstName": user.first_name,
        "lastName": user.last_name,
        "isActive": user.is_active,
        "emailVerified": user.email_verified,
        "organizationId": str(user.organization_id),
        "roleId": str(user.role_id),
        "createdAt": user.created_at.isoformat() if user.created_at else None,
        "role": {"id": str(user.role.id), "name": user.role.name, "description": user.role.description} if user.role else None,
        "organization": {"id": str(user.organization.id), "name": user.organization.name, "isActive": user.organization.is_active} if user.organization else None,
    }


def _user_detail(user: User) -> dict:
    assignments = []
    for a in user.location_assignments:
        if not a.is_active:
            continue
        assignments.append({
            "id": str(a.id),
            "locationId": str(a.location_id),
            "assignedAt": a.assigned_at.isoformat() if a.assigned_at else None,
            "locationName": a.location.name if a.location else None,
        })
    return {
        "id": str(user.id),
        "email": user.email,
        "firstName": user.first_name,
        "lastName": user.last_name,
        "phone": user.phone,
        "isActive": user.is_active,
        "emailVerified": user.email_verified,
        "organizationId": str(user.organization_id),
        "roleId": str(user.role_id),
        "createdAt": user.created_at.isoformat() if user.created_at else None,
        "updatedAt": user.updated_at.isoformat() if user.updated_at else None,
        "lastLoginAt": user.last_login_at.isoformat() if user.last_login_at else None,
        "role": {"id": str(user.role.id), "name": user.role.name, "description": user.role.description} if user.role else None,
        "organization": {"id": str(user.organization.id), "name": user.organization.name, "isActive": user.organization.is_active} if user.organization else None,
        "locationAssignments": assignments,
    }


def list_users(
    db: Session,
    organization_id: UUID,
    search: str | None = None,
    role_name: str | None = None,
    include_inactive: bool = False,
    page: int = 1,
    limit: int = 25,
) -> dict:
    limit = min(max(limit, 1), 100)
    offset = (page - 1) * limit

    q = (
        db.query(User)
        .options(joinedload(User.organization), joinedload(User.role))
        .filter(User.organization_id == organization_id)
    )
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


def get_user(db: Session, user_id: UUID, organization_id: UUID) -> dict:
    user = (
        db.query(User)
        .options(
            joinedload(User.organization),
            joinedload(User.role),
            joinedload(User.location_assignments).joinedload(UserLocationAssignment.location),
        )
        .filter(User.id == user_id, User.organization_id == organization_id)
        .first()
    )
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")
    return _user_detail(user)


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
            loc = db.query(Location).filter(Location.id == loc_id, Location.organization_id == organization_id).first()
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
        .options(joinedload(User.organization), joinedload(User.role), joinedload(User.location_assignments).joinedload(UserLocationAssignment.location))
        .filter(User.id == user.id)
        .first()
    )
    return _user_detail(user)


def update_user(
    db: Session,
    user_id: UUID,
    organization_id: UUID,
    first_name: str | None = None,
    last_name: str | None = None,
    phone: str | None = None,
    is_active: bool | None = None,
    role_id: UUID | None = None,
    location_ids: list[UUID] | None = None,
) -> dict:
    user = (
        db.query(User)
        .options(joinedload(User.organization), joinedload(User.role), joinedload(User.location_assignments).joinedload(UserLocationAssignment.location))
        .filter(User.id == user_id, User.organization_id == organization_id)
        .first()
    )
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")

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
        for a in user.location_assignments:
            a.is_active = False
        for loc_id in location_ids:
            loc = db.query(Location).filter(Location.id == loc_id, Location.organization_id == organization_id).first()
            if loc:
                existing = db.query(UserLocationAssignment).filter(
                    UserLocationAssignment.user_id == user_id,
                    UserLocationAssignment.location_id == loc_id,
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
    return _user_detail(user)


def list_roles(db: Session, organization_id: UUID) -> list[dict]:
    roles = (
        db.query(Role)
        .filter(
            or_(
                Role.organization_id == organization_id,
                Role.organization_id.is_(None),
            )
        )
        .all()
    )
    return [{"id": str(r.id), "name": r.name, "description": r.description} for r in roles]


def list_locations(db: Session, organization_id: UUID) -> list[dict]:
    locs = db.query(Location).filter(Location.organization_id == organization_id, Location.is_active == True).all()
    return [
        {"id": str(l.id), "name": l.name, "address": l.address, "isActive": l.is_active, "organizationId": str(l.organization_id)}
        for l in locs
    ]
