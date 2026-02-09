"""Ensure default system roles exist (used by mobile app). Safe to run on every startup."""
from uuid import uuid4

from app.db.session import SessionLocal
from app.models.role import Role


DEFAULT_SYSTEM_ROLES = [
    ("admin", "Organization administrator"),
    ("chef", "Chef"),
    ("manager", "Manager"),
    ("sous_chef", "Sous chef"),
    ("line_cook", "Line cook"),
    ("prep_cook", "Prep cook"),
    ("viewer", "View-only access"),
]


def ensure_default_system_roles() -> None:
    db = SessionLocal()
    try:
        for name, description in DEFAULT_SYSTEM_ROLES:
            exists = (
                db.query(Role)
                .filter(Role.name == name, Role.organization_id.is_(None))
                .first()
            )
            if not exists:
                role = Role(
                    id=uuid4(),
                    name=name,
                    description=description,
                    permissions=[],
                    is_system_role=True,
                    organization_id=None,
                )
                db.add(role)
        db.commit()
    except Exception:
        db.rollback()
        raise
    finally:
        db.close()
