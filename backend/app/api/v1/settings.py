from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.core.deps import CurrentUser, DbSession
from app.db.utils import org_id_eq
from app.models.organization import Organization
from app.models.user import User
from app.models.role import Role
from app.models.session import Session
from app.models.location import Location
from app.models.user_location_assignment import UserLocationAssignment
from app.models.product import Product
from app.models.shopping_list import ShoppingList, ShoppingListItem
from app.models.recipe import Recipe
from app.models.supplier import Supplier, SupplierAccount
from app.models.order_model import Order, OrderLine
from app.schemas.settings import OrganizationOut, OrganizationUpdate, ProfileOut, ProfileUpdate

router = APIRouter(prefix="/settings", tags=["settings"])


def _org_to_dict(org):
    settings = org.settings if isinstance(org.settings, dict) else {}
    return {
        "id": str(org.id),
        "name": org.name,
        "domain": org.domain,
        "isActive": org.is_active,
        "logoUrl": settings.get("logo_url") or settings.get("logoUrl"),
    }


@router.get("/organization", response_model=dict)
def get_organization(db: DbSession, current_user: CurrentUser):
    org = db.query(Organization).filter(Organization.id == current_user.organization_id).first()
    if not org:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Organization not found")
    return _org_to_dict(org)


@router.put("/organization")
def update_organization(body: OrganizationUpdate, db: DbSession, current_user: CurrentUser):
    org = db.query(Organization).filter(Organization.id == current_user.organization_id).first()
    if not org:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Organization not found")
    if body.name is not None:
        org.name = body.name
    if body.domain is not None:
        org.domain = body.domain
    if body.logo_url is not None:
        settings = dict(org.settings) if isinstance(org.settings, dict) else {}
        if body.logo_url:
            settings["logo_url"] = body.logo_url
        else:
            settings.pop("logo_url", None)
            settings.pop("logoUrl", None)
        org.settings = settings if settings else None
    db.commit()
    db.refresh(org)
    return _org_to_dict(org)


@router.delete("/organization")
def delete_organization(db: DbSession, current_user: CurrentUser):
    """Delete the current user's organization and all related data. Cannot be undone."""
    org_id: UUID = current_user.organization_id
    org = db.query(Organization).filter(Organization.id == org_id).first()
    if not org:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Organization not found")

    # Delete in dependency order (bulk delete does not trigger ORM cascade)
    user_ids = [r[0] for r in db.query(User.id).filter(org_id_eq(User.organization_id, org_id)).all()]
    order_ids = [r[0] for r in db.query(Order.id).filter(org_id_eq(Order.organization_id, org_id)).all()]
    list_ids = [r[0] for r in db.query(ShoppingList.id).filter(org_id_eq(ShoppingList.organization_id, org_id)).all()]

    if order_ids:
        db.query(OrderLine).filter(OrderLine.order_id.in_(order_ids)).delete(synchronize_session=False)
    db.query(Order).filter(org_id_eq(Order.organization_id, org_id)).delete(synchronize_session=False)
    if list_ids:
        db.query(ShoppingListItem).filter(ShoppingListItem.shopping_list_id.in_(list_ids)).delete(synchronize_session=False)
    db.query(ShoppingList).filter(org_id_eq(ShoppingList.organization_id, org_id)).delete(synchronize_session=False)
    db.query(Recipe).filter(org_id_eq(Recipe.organization_id, org_id)).delete(synchronize_session=False)
    db.query(Product).filter(org_id_eq(Product.organization_id, org_id)).delete(synchronize_session=False)
    db.query(SupplierAccount).filter(SupplierAccount.supplier_id.in_(
        db.query(Supplier.id).filter(org_id_eq(Supplier.organization_id, org_id))
    )).delete(synchronize_session=False)
    db.query(Supplier).filter(org_id_eq(Supplier.organization_id, org_id)).delete(synchronize_session=False)
    db.query(Location).filter(org_id_eq(Location.organization_id, org_id)).delete(synchronize_session=False)
    if user_ids:
        db.query(Session).filter(Session.user_id.in_(user_ids)).delete(synchronize_session=False)
        db.query(UserLocationAssignment).filter(UserLocationAssignment.user_id.in_(user_ids)).delete(synchronize_session=False)
    db.query(User).filter(org_id_eq(User.organization_id, org_id)).delete(synchronize_session=False)
    db.query(Role).filter(org_id_eq(Role.organization_id, org_id)).delete(synchronize_session=False)
    db.query(Organization).filter(Organization.id == org_id).delete(synchronize_session=False)
    db.commit()
    return {"message": "Organization deleted"}


@router.get("/profile", response_model=dict)
def get_profile(current_user: CurrentUser):
    return {
        "id": str(current_user.id),
        "email": current_user.email,
        "firstName": current_user.first_name,
        "lastName": current_user.last_name,
        "phone": current_user.phone,
        "organizationId": str(current_user.organization_id),
    }


@router.put("/profile")
def update_profile(body: ProfileUpdate, db: DbSession, current_user: CurrentUser):
    if body.first_name is not None:
        current_user.first_name = body.first_name
    if body.last_name is not None:
        current_user.last_name = body.last_name
    if body.phone is not None:
        current_user.phone = body.phone
    db.commit()
    db.refresh(current_user)
    return {
        "id": str(current_user.id),
        "email": current_user.email,
        "firstName": current_user.first_name,
        "lastName": current_user.last_name,
        "phone": current_user.phone,
        "organizationId": str(current_user.organization_id),
    }
