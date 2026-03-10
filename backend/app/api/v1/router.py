from fastapi import APIRouter
from app.api.v1 import auth, users, admin, ingredients, shopping_lists, recipes, suppliers, orders, reports, dashboard, settings, locations, tax_rates, organizations

api_router = APIRouter()
api_router.include_router(auth.router)
api_router.include_router(organizations.router)
api_router.include_router(tax_rates.router)
api_router.include_router(users.router)
api_router.include_router(admin.router)
api_router.include_router(locations.router)
api_router.include_router(ingredients.router)
api_router.include_router(shopping_lists.router)
api_router.include_router(recipes.router)
api_router.include_router(suppliers.router)
api_router.include_router(orders.router)
api_router.include_router(reports.router)
api_router.include_router(dashboard.router)
api_router.include_router(settings.router)
