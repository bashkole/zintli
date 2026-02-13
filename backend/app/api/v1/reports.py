import logging
from datetime import date

from fastapi import APIRouter, Depends, Query
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.core.deps import CurrentUser, DbSession
from app.db.utils import org_id_eq
from app.models.user import User
from app.models.product import Product
from app.models.recipe import Recipe
from app.models.supplier import Supplier
from app.models.order_model import Order

router = APIRouter(prefix="/reports", tags=["reports"])
logger = logging.getLogger(__name__)

ORDER_STATUSES = ("PENDING", "APPROVED", "ORDERED", "IN_TRANSIT", "DELIVERED", "CANCELLED")

REPORT_TYPES = [
    {"id": "cost", "name": "Cost report", "description": "Recipe and ingredient cost analysis"},
    {"id": "orders", "name": "Orders summary", "description": "Orders by status and period"},
    {"id": "suppliers", "name": "Supplier report", "description": "Supplier performance and spend"},
]


@router.get("/types")
def list_report_types(current_user: CurrentUser):
    return {"reportTypes": REPORT_TYPES}


def _counts_for_org(db: Session, org_id):
    """Return count scalars for each entity; never raise."""
    def count(model, col):
        try:
            r = db.query(func.count(col)).filter(org_id_eq(model.organization_id, org_id)).scalar()
            return r if r is not None else 0
        except Exception as e:
            logger.warning("Count failed for %s: %s", model.__tablename__, e)
            return 0
    return {
        "users": count(User, User.id),
        "ingredients": count(Product, Product.id),
        "recipes": count(Recipe, Recipe.id),
        "suppliers": count(Supplier, Supplier.id),
        "orders": count(Order, Order.id),
    }


@router.get("/summary")
def report_summary(
    db: DbSession,
    current_user: CurrentUser,
    from_: date | None = Query(None, alias="from"),
    to: date | None = Query(None),
):
    org_id = current_user.organization_id
    counts = _counts_for_org(db, org_id)
    return {"counts": counts}


@router.get("/orders-summary")
def orders_summary(db: DbSession, current_user: CurrentUser):
    org_id = current_user.organization_id
    by_status = {}
    for st in ORDER_STATUSES:
        count = db.query(func.count(Order.id)).filter(
            org_id_eq(Order.organization_id, org_id),
            Order.status == st,
        ).scalar() or 0
        by_status[st] = count
    total = sum(by_status.values())
    return {"byStatus": by_status, "total": total}
