from fastapi import APIRouter, Depends
from sqlalchemy import func
from app.core.deps import CurrentUser, DbSession
from app.models.user import User
from app.models.product import Product
from app.models.recipe import Recipe
from app.models.supplier import Supplier
from app.models.order_model import Order
from app.models.location import Location

router = APIRouter(prefix="/dashboard", tags=["dashboard"])


@router.get("/counts")
def dashboard_counts(db: DbSession, current_user: CurrentUser):
    org_id = current_user.organization_id
    locations = (
        db.query(Location.id, Location.name)
        .filter(Location.organization_id == org_id, Location.is_active == True)
        .order_by(Location.name)
        .all()
    )
    return {
        "users": db.query(func.count(User.id)).filter(User.organization_id == org_id).scalar() or 0,
        "ingredients": db.query(func.count(Product.id)).filter(Product.organization_id == org_id).scalar() or 0,
        "recipes": db.query(func.count(Recipe.id)).filter(Recipe.organization_id == org_id).scalar() or 0,
        "suppliers": db.query(func.count(Supplier.id)).filter(Supplier.organization_id == org_id).scalar() or 0,
        "orders": db.query(func.count(Order.id)).filter(Order.organization_id == org_id).scalar() or 0,
        "locations": len(locations),
        "sites": [{"id": str(r[0]), "name": (r[1] or "")} for r in locations],
    }
