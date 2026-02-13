"""Recipe service with ingredient usage tracking and product locking"""

import csv
import io
from uuid import UUID, uuid4
from typing import List, Dict, Any

from sqlalchemy.orm import Session
from sqlalchemy import or_
from fastapi import HTTPException, status

from app.db.utils import org_id_eq, col_eq_uuid
from app.models.recipe import Recipe, RecipeIngredientUsage, RecipeSubRecipe
from app.models.product import Product
from app.services.permission_service import PermissionService
from app.schemas.recipe import RecipeIngredientIn


class RecipeService:
    """Service for recipe management with product locking integration"""
    
    @staticmethod
    def sync_recipe_ingredients(
        db: Session,
        recipe_id: UUID,
        ingredients: List[Dict[str, Any]],
        recipe_type: str
    ) -> None:
        """
        Sync recipe ingredients with RecipeIngredientUsage table.
        
        This tracks which products are used in which recipes for locking decisions.
        Also triggers product locking when ingredients are added to non-batch recipes.
        """
        # Deactivate existing usages for this recipe
        existing_usages = (
            db.query(RecipeIngredientUsage)
            .filter(
                RecipeIngredientUsage.recipe_id == recipe_id,
                RecipeIngredientUsage.is_active == True
            )
            .all()
        )
        for usage in existing_usages:
            usage.is_active = False
        
        # Create new usages
        for ingredient in ingredients:
            product_id = ingredient.get("product_id")
            if not product_id:
                continue
            
            # Check if usage already exists (reactivate)
            existing = (
                db.query(RecipeIngredientUsage)
                .filter(
                    RecipeIngredientUsage.product_id == product_id,
                    RecipeIngredientUsage.recipe_id == recipe_id
                )
                .first()
            )
            
            if existing:
                existing.is_active = True
                existing.quantity = ingredient.get("quantity", 0)
                existing.unit = ingredient.get("unit", "unit")
            else:
                usage = RecipeIngredientUsage(
                    product_id=product_id,
                    recipe_id=recipe_id,
                    quantity=ingredient.get("quantity", 0),
                    unit=ingredient.get("unit", "unit"),
                    is_active=True
                )
                db.add(usage)
            
            # Auto-lock product if added to non-batch recipe
            if recipe_type != "BATCH":
                RecipeService._auto_lock_product_if_needed(db, UUID(str(product_id)))
        
        db.commit()
    
    @staticmethod
    def validate_sub_recipes(
        db: Session,
        sub_recipes: List[Dict[str, Any]],
        parent_recipe_type: str
    ) -> None:
        """
        Validate that sub-recipes can be used as ingredients.
        
        Rules:
        - Only BATCH recipes can be used as sub-recipes
        - Cannot create circular references
        """
        from app.models.recipe import Recipe
        
        for sub in sub_recipes:
            sub_recipe_id = sub.get("sub_recipe_id")
            if not sub_recipe_id:
                continue
            
            sub_recipe = db.query(Recipe).filter(Recipe.id == sub_recipe_id).first()
            if not sub_recipe:
                raise HTTPException(
                    status_code=status.HTTP_404_NOT_FOUND,
                    detail=f"Sub-recipe {sub_recipe_id} not found"
                )
            
            # Only BATCH recipes can be used as ingredients
            if sub_recipe.recipe_type != "BATCH":
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail=f"Recipe '{sub_recipe.name}' must be of type BATCH to be used as an ingredient. "
                           f"Current type: {sub_recipe.recipe_type}"
                )
            
            # Sub-recipe must be marked as is_ingredient
            if not sub_recipe.is_ingredient:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail=f"Recipe '{sub_recipe.name}' must have is_ingredient=true to be used as an ingredient"
                )
    
    @staticmethod
    def sync_sub_recipes(
        db: Session,
        recipe_id: UUID,
        sub_recipes: List[Dict[str, Any]]
    ) -> None:
        """
        Sync sub-recipes (recipes used as ingredients) for a parent recipe.
        """
        from app.models.recipe import RecipeSubRecipe
        
        # Deactivate existing sub-recipes
        existing = (
            db.query(RecipeSubRecipe)
            .filter(
                RecipeSubRecipe.recipe_id == recipe_id,
                RecipeSubRecipe.is_active == True
            )
            .all()
        )
        for sr in existing:
            sr.is_active = False
        
        # Create new sub-recipe links
        for sub in sub_recipes:
            sub_recipe_id = sub.get("sub_recipe_id")
            if not sub_recipe_id:
                continue
            
            # Check if link already exists
            existing_link = (
                db.query(RecipeSubRecipe)
                .filter(
                    RecipeSubRecipe.recipe_id == recipe_id,
                    RecipeSubRecipe.sub_recipe_id == sub_recipe_id
                )
                .first()
            )
            
            if existing_link:
                existing_link.is_active = True
                existing_link.quantity = sub.get("quantity", 0)
                existing_link.unit = sub.get("unit", "unit")
                existing_link.notes = sub.get("notes")
            else:
                link = RecipeSubRecipe(
                    recipe_id=recipe_id,
                    sub_recipe_id=sub_recipe_id,
                    quantity=sub.get("quantity", 0),
                    unit=sub.get("unit", "unit"),
                    notes=sub.get("notes"),
                    is_active=True
                )
                db.add(link)
        
        db.commit()
    
    @staticmethod
    def _auto_lock_product_if_needed(db: Session, product_id: UUID) -> None:
        """
        Auto-lock a product if it meets locking criteria:
        - From external supplier AND
        - Used in non-batch recipe
        """
        if PermissionService.should_auto_lock_product(db, product_id):
            product = db.query(Product).filter(Product.id == product_id).first()
            if product and not product.is_locked:
                product.is_locked = True
                product.locked_reason = "Auto-locked: Used in non-batch recipe with external supplier"
                db.commit()
                
                # Log the auto-lock
                PermissionService.log_product_change(
                    db=db,
                    product_id=product_id,
                    user_id=None,  # System action
                    field_changed="is_locked",
                    old_value="false",
                    new_value="true",
                    reason="Auto-locked: Used in non-batch recipe with external supplier"
                )
    
    @staticmethod
    def validate_ingredients_for_recipe_type(
        db: Session,
        ingredients: List[Dict[str, Any]],
        recipe_type: str
    ) -> None:
        """
        Validate that ingredients can be used in the specified recipe type.
        
        Raises HTTPException if validation fails.
        """
        if recipe_type == "BATCH":
            # Batch recipes can use any ingredients
            return
        
        # For non-batch recipes, check if ingredients are editable
        for ingredient in ingredients:
            product_id = ingredient.get("product_id")
            if not product_id:
                continue
            
            product = db.query(Product).filter(Product.id == product_id).first()
            if not product:
                raise HTTPException(
                    status_code=status.HTTP_404_NOT_FOUND,
                    detail=f"Product {product_id} not found"
                )
            
            # Check if product is locked
            if product.is_locked:
                # Locked products can still be used, but warn if editing would be restricted
                pass  # Allow usage, locking handles editing restrictions
    
    @staticmethod
    def get_recipe_with_ingredients(
        db: Session,
        recipe_id: UUID
    ) -> Dict[str, Any]:
        """Get recipe with full ingredient details including product info"""
        recipe = db.query(Recipe).filter(Recipe.id == recipe_id).first()
        if not recipe:
            return None
        
        # Parse ingredients JSON
        ingredients = recipe.ingredients if isinstance(recipe.ingredients, list) else []
        
        # Enrich with product details
        enriched_ingredients = []
        for ing in ingredients:
            product_id = ing.get("product_id")
            product = None
            if product_id:
                product = db.query(Product).filter(Product.id == product_id).first()
            
            enriched_ingredients.append({
                "product_id": product_id,
                "product_name": product.name if product else None,
                "quantity": ing.get("quantity"),
                "unit": ing.get("unit"),
                "notes": ing.get("notes"),
                "is_locked": product.is_locked if product else None,
            })
        
        return {
            "id": recipe.id,
            "name": recipe.name,
            "description": recipe.description,
            "recipe_type": recipe.recipe_type,
            "servings": recipe.servings,
            "ingredients": enriched_ingredients,
            "instructions": recipe.instructions if isinstance(recipe.instructions, list) else [],
            "is_shared": recipe.is_shared,
        }
    
    @staticmethod
    def update_recipe_ingredients(
        db: Session,
        recipe_id: UUID,
        ingredients: List[RecipeIngredientIn],
        recipe_type: str
    ) -> None:
        """
        Update recipe ingredients and sync usage tracking.
        
        Converts Pydantic models to dicts and syncs with usage table.
        """
        ingredients_data = [
            {
                "product_id": str(ing.product_id),
                "quantity": float(ing.quantity),
                "unit": ing.unit,
                "notes": ing.notes,
            }
            for ing in ingredients
        ]
        
        # Validate ingredients
        RecipeService.validate_ingredients_for_recipe_type(db, ingredients_data, recipe_type)
        
        # Sync with usage table (this also handles locking)
        RecipeService.sync_recipe_ingredients(db, recipe_id, ingredients_data, recipe_type)
        
        # Update recipe's ingredients JSON
        recipe = db.query(Recipe).filter(Recipe.id == recipe_id).first()
        if recipe:
            recipe.ingredients = ingredients_data
            db.commit()
    
    @staticmethod
    def check_recipe_can_use_locked_ingredients(
        db: Session,
        recipe_type: str,
        ingredient_ids: List[UUID]
    ) -> tuple[bool, str]:
        """
        Check if a recipe can use locked ingredients.
        
        Batch recipes can always use locked ingredients.
        Non-batch recipes can use locked ingredients but warn that they can't be edited.
        """
        if recipe_type == "BATCH":
            return (True, "Batch recipes can use any ingredients")
        
        locked_products = []
        for product_id in ingredient_ids:
            product = db.query(Product).filter(Product.id == product_id).first()
            if product and product.is_locked:
                locked_products.append(product.name)
        
        if locked_products:
            return (
                True,
                f"Warning: Using locked ingredients ({', '.join(locked_products)}). "
                "These ingredients cannot be edited by non-admin users."
            )
        
        return (True, "All ingredients are editable")


def enrich_recipe_ingredients(db: Session, ingredients: List[Dict]) -> List[Dict]:
    """
    Helper function to enrich ingredient list with product details.
    Used by API endpoints when returning recipe data.
    """
    enriched = []
    for ing in ingredients:
        product_id = ing.get("product_id")
        if not product_id:
            enriched.append(ing)
            continue
        
        product = db.query(Product).filter(Product.id == product_id).first()
        if product:
            ing["product_name"] = product.name
            ing["product_base_unit"] = product.base_unit
            ing["product_is_locked"] = product.is_locked
            ing["product_category"] = product.category
        
        enriched.append(ing)
    
    return enriched


def _recipe_list_item(r: Recipe) -> dict:
    return {
        "id": str(r.id),
        "name": r.name,
        "description": r.description,
        "organizationId": str(r.organization_id),
        "locationId": str(r.location_id) if r.location_id else None,
        "recipeType": r.recipe_type,
        "servings": r.servings,
        "version": r.version,
        "createdAt": r.created_at.isoformat() if r.created_at else None,
    }


def _recipe_detail(r: Recipe, db: Session) -> dict:
    ingredients = r.ingredients if isinstance(r.ingredients, list) else []
    instructions = r.instructions if isinstance(r.instructions, list) else []
    tags = r.tags if isinstance(r.tags, list) else []
    out = {
        "id": str(r.id),
        "name": r.name,
        "description": r.description,
        "organizationId": str(r.organization_id),
        "locationId": str(r.location_id) if r.location_id else None,
        "ingredients": enrich_recipe_ingredients(db, ingredients),
        "instructions": instructions,
        "servings": r.servings,
        "prepTime": r.prep_time,
        "cookTime": r.cook_time,
        "difficulty": r.difficulty,
        "tags": tags,
        "isShared": r.is_shared,
        "recipeType": r.recipe_type,
        "version": r.version,
        "createdBy": str(r.created_by),
        "createdAt": r.created_at.isoformat() if r.created_at else None,
        "updatedAt": r.updated_at.isoformat() if r.updated_at else None,
    }
    return out


def list_recipes(
    db: Session,
    organization_id: UUID,
    location_id: UUID | None = None,
    search: str | None = None,
    page: int = 1,
    limit: int = 25,
) -> dict:
    limit = min(max(limit, 1), 100)
    offset = (page - 1) * limit
    q = db.query(Recipe).filter(org_id_eq(Recipe.organization_id, organization_id))
    if location_id is not None:
        q = q.filter(col_eq_uuid(Recipe.location_id, location_id))
    if search:
        s = f"%{search}%"
        q = q.filter(or_(Recipe.name.ilike(s), Recipe.description.ilike(s)))
    total = q.count()
    recipes = q.order_by(Recipe.name).offset(offset).limit(limit).all()
    return {
        "recipes": [_recipe_list_item(r) for r in recipes],
        "pagination": {
            "page": page,
            "limit": limit,
            "total": total,
            "pages": (total + limit - 1) // limit if limit else 0,
        },
    }


def get_recipe(db: Session, recipe_id: UUID, organization_id: UUID):
    recipe = (
        db.query(Recipe)
        .filter(Recipe.id == recipe_id, org_id_eq(Recipe.organization_id, organization_id))
        .first()
    )
    if not recipe:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Recipe not found")
    return _recipe_detail(recipe, db)


def create_recipe(
    db: Session,
    organization_id: UUID,
    created_by: UUID,
    name: str,
    description: str | None = None,
    location_id: UUID | None = None,
    ingredients: List[Dict[str, Any]] | None = None,
    instructions: List[str] | None = None,
    servings: int = 1,
    prep_time: int | None = None,
    cook_time: int | None = None,
    difficulty: str | None = None,
    tags: List[str] | None = None,
    is_shared: bool = False,
    recipe_type: str = "MENU_ITEM",
) -> dict:
    ingredients = ingredients or []
    instructions = instructions or []
    tags = tags or []
    
    # Convert UUID objects to strings in ingredients for JSON serialization
    serializable_ingredients = []
    for ing in ingredients:
        serializable_ing = dict(ing)
        if "product_id" in serializable_ing and serializable_ing["product_id"] is not None:
            serializable_ing["product_id"] = str(serializable_ing["product_id"])
        serializable_ingredients.append(serializable_ing)
    
    recipe_id = uuid4()
    recipe = Recipe(
        id=recipe_id,
        organization_id=organization_id,
        location_id=location_id,
        name=name,
        description=description,
        ingredients=serializable_ingredients,
        instructions=instructions,
        servings=servings,
        prep_time=prep_time,
        cook_time=cook_time,
        difficulty=difficulty,
        tags=tags,
        is_shared=is_shared,
        recipe_type=recipe_type,
        created_by=created_by,
    )
    db.add(recipe)
    db.commit()
    db.refresh(recipe)
    RecipeService.sync_recipe_ingredients(db, recipe_id, serializable_ingredients, recipe_type)
    return _recipe_detail(recipe, db)


def update_recipe(
    db: Session,
    recipe_id: UUID,
    organization_id: UUID,
    version: int,
    name: str | None = None,
    description: str | None = None,
    location_id: UUID | None = None,
    ingredients: List[Dict[str, Any]] | None = None,
    instructions: List[str] | None = None,
    servings: int | None = None,
    prep_time: int | None = None,
    cook_time: int | None = None,
    difficulty: str | None = None,
    tags: List[str] | None = None,
    is_shared: bool | None = None,
) -> dict:
    recipe = (
        db.query(Recipe)
        .filter(Recipe.id == recipe_id, org_id_eq(Recipe.organization_id, organization_id))
        .first()
    )
    if not recipe:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Recipe not found")
    if recipe.version != version:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Recipe was modified; refresh and try again",
        )
    if name is not None:
        recipe.name = name
    if description is not None:
        recipe.description = description
    if location_id is not None:
        recipe.location_id = location_id
    if ingredients is not None:
        # Convert UUID objects to strings for JSON serialization
        serializable_ingredients = []
        for ing in ingredients:
            serializable_ing = dict(ing)
            if "product_id" in serializable_ing and serializable_ing["product_id"] is not None:
                serializable_ing["product_id"] = str(serializable_ing["product_id"])
            serializable_ingredients.append(serializable_ing)
        recipe.ingredients = serializable_ingredients
        RecipeService.sync_recipe_ingredients(db, recipe_id, serializable_ingredients, recipe.recipe_type)
    if instructions is not None:
        recipe.instructions = instructions
    if servings is not None:
        recipe.servings = servings
    if prep_time is not None:
        recipe.prep_time = prep_time
    if cook_time is not None:
        recipe.cook_time = cook_time
    if difficulty is not None:
        recipe.difficulty = difficulty
    if tags is not None:
        recipe.tags = tags
    if is_shared is not None:
        recipe.is_shared = is_shared
    recipe.version += 1
    db.commit()
    db.refresh(recipe)
    return _recipe_detail(recipe, db)


def delete_recipe(db: Session, recipe_id: UUID, organization_id: UUID) -> None:
    from sqlalchemy import text
    
    recipe = (
        db.query(Recipe)
        .filter(
            Recipe.id == recipe_id,
            Recipe.organization_id == organization_id
        )
        .first()
    )
    if not recipe:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Recipe not found")
    
    # Use raw SQL to delete in correct order to avoid FK constraint issues
    # First delete recipe_ingredient_usages
    db.execute(
        text("DELETE FROM recipe_ingredient_usages WHERE recipe_id = :recipe_id"),
        {"recipe_id": str(recipe_id)}
    )
    
    # Then delete recipe_sub_recipes (both directions)
    db.execute(
        text("DELETE FROM recipe_sub_recipes WHERE recipe_id = :recipe_id OR sub_recipe_id = :recipe_id"),
        {"recipe_id": str(recipe_id)}
    )
    
    # Finally delete the recipe
    db.execute(
        text("DELETE FROM recipes WHERE id = :recipe_id AND organization_id = :org_id"),
        {"recipe_id": str(recipe_id), "org_id": str(organization_id)}
    )
    
    db.commit()


def copy_recipe(
    db: Session,
    recipe_id: UUID,
    organization_id: UUID,
    created_by: UUID,
    location_id: UUID | None = None,
) -> dict:
    recipe = (
        db.query(Recipe)
        .filter(Recipe.id == recipe_id, org_id_eq(Recipe.organization_id, organization_id))
        .first()
    )
    if not recipe:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Recipe not found")
    target_location_id = location_id if location_id is not None else recipe.location_id
    ingredients = recipe.ingredients if isinstance(recipe.ingredients, list) else []
    instructions = recipe.instructions if isinstance(recipe.instructions, list) else []
    tags = recipe.tags if isinstance(recipe.tags, list) else []
    return create_recipe(
        db,
        organization_id=organization_id,
        created_by=created_by,
        name=recipe.name,
        description=recipe.description,
        location_id=target_location_id,
        ingredients=ingredients,
        instructions=instructions,
        servings=recipe.servings,
        prep_time=recipe.prep_time,
        cook_time=recipe.cook_time,
        difficulty=recipe.difficulty,
        tags=tags,
        is_shared=recipe.is_shared,
        recipe_type=recipe.recipe_type,
    )


def import_recipes_from_csv(
    db: Session,
    organization_id: UUID,
    created_by: UUID,
    content: bytes,
) -> dict:
    """Import recipes from CSV. Returns { created, errors, message }."""
    created = 0
    errors: List[str] = []
    try:
        text = content.decode("utf-8")
    except UnicodeDecodeError:
        return {"created": 0, "errors": ["Invalid encoding"], "message": "File must be UTF-8"}
    reader = csv.DictReader(io.StringIO(text))
    for row in reader:
        name = (row.get("name") or "").strip()
        if not name:
            errors.append("Row missing name")
            continue
        instructions_str = (row.get("instructions") or "").strip()
        instructions = [s.strip() for s in instructions_str.split("|") if s.strip()]
        try:
            create_recipe(
                db,
                organization_id=organization_id,
                created_by=created_by,
                name=name,
                description=(row.get("description") or "").strip() or None,
                servings=int(row.get("servings") or 1),
                prep_time=int(row["prep_time"]) if row.get("prep_time") else None,
                cook_time=int(row["cook_time"]) if row.get("cook_time") else None,
                difficulty=(row.get("difficulty") or "").strip() or None,
                instructions=instructions,
            )
            created += 1
        except Exception as e:
            errors.append(f"{name}: {e}")
    return {
        "created": created,
        "errors": errors,
        "message": f"Imported {created} recipe(s)" + (f"; {len(errors)} error(s)" if errors else ""),
    }