from uuid import UUID

from fastapi import APIRouter, Depends, Query
from app.core.deps import CurrentUser, DbSession
from app.services import recipe_service
from app.schemas.recipe import RecipeCreate, RecipeUpdate

router = APIRouter(prefix="/recipes", tags=["recipes"])


@router.get("")
def list_recipes(
    db: DbSession,
    current_user: CurrentUser,
    search: str | None = Query(None),
    locationId: UUID | None = Query(None),
    page: int = Query(1, ge=1),
    limit: int = Query(25, ge=1, le=100),
):
    return recipe_service.list_recipes(
        db,
        organization_id=current_user.organization_id,
        location_id=locationId,
        search=search,
        page=page,
        limit=limit,
    )


@router.get("/{recipe_id}")
def get_recipe(
    recipe_id: UUID,
    db: DbSession,
    current_user: CurrentUser,
):
    return recipe_service.get_recipe(db, recipe_id, current_user.organization_id)


@router.post("")
def create_recipe(
    body: RecipeCreate,
    db: DbSession,
    current_user: CurrentUser,
):
    ingredients = [
        {"product_id": i.product_id, "quantity": i.quantity, "unit": i.unit, "notes": i.notes}
        for i in body.ingredients
    ]
    return recipe_service.create_recipe(
        db,
        organization_id=current_user.organization_id,
        created_by=current_user.id,
        name=body.name,
        description=body.description,
        location_id=body.location_id,
        ingredients=ingredients,
        instructions=body.instructions,
        servings=body.servings,
        prep_time=body.prep_time,
        cook_time=body.cook_time,
        difficulty=body.difficulty,
        tags=body.tags,
        is_shared=body.is_shared,
    )


@router.put("/{recipe_id}")
def update_recipe(
    recipe_id: UUID,
    body: RecipeUpdate,
    db: DbSession,
    current_user: CurrentUser,
):
    ingredients = None
    if body.ingredients is not None:
        ingredients = [
            {"product_id": i.product_id, "quantity": i.quantity, "unit": i.unit, "notes": i.notes}
            for i in body.ingredients
        ]
    return recipe_service.update_recipe(
        db,
        recipe_id=recipe_id,
        organization_id=current_user.organization_id,
        version=body.version,
        name=body.name,
        description=body.description,
        location_id=body.location_id,
        ingredients=ingredients,
        instructions=body.instructions,
        servings=body.servings,
        prep_time=body.prep_time,
        cook_time=body.cook_time,
        difficulty=body.difficulty,
        tags=body.tags,
        is_shared=body.is_shared,
    )


@router.delete("/{recipe_id}")
def delete_recipe(
    recipe_id: UUID,
    db: DbSession,
    current_user: CurrentUser,
):
    recipe_service.delete_recipe(db, recipe_id, current_user.organization_id)
    return {"message": "Deleted"}
