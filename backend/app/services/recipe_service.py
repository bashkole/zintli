import csv
import io
import logging
from uuid import UUID, uuid4

from sqlalchemy.orm import Session
from sqlalchemy import or_
from fastapi import HTTPException, status

from app.models.recipe import Recipe
from app.models.product import Product

logger = logging.getLogger(__name__)

RECIPE_CSV_COLUMNS = ["name", "description", "servings", "prep_time", "cook_time", "difficulty", "instructions"]


def _ingredient_to_json(item: dict) -> dict:
    return {
        "productId": str(item["product_id"]) if isinstance(item.get("product_id"), UUID) else item.get("product_id"),
        "quantity": item["quantity"],
        "unit": item["unit"],
        "notes": item.get("notes"),
    }


def _recipe_list_item(r: Recipe) -> dict:
    return {
        "id": str(r.id),
        "name": r.name or "",
        "description": r.description if r.description is not None else None,
        "organizationId": str(r.organization_id),
        "locationId": str(r.location_id) if r.location_id else None,
        "servings": r.servings if r.servings is not None else 1,
        "version": r.version if r.version is not None else 1,
        "createdAt": r.created_at.isoformat() if r.created_at else None,
    }


def _recipe_detail(r: Recipe) -> dict:
    ingredients = r.ingredients if isinstance(r.ingredients, list) else []
    instructions = r.instructions if isinstance(r.instructions, list) else []
    return {
        "id": str(r.id),
        "name": r.name,
        "description": r.description,
        "organizationId": str(r.organization_id),
        "locationId": str(r.location_id) if r.location_id else None,
        "ingredients": ingredients,
        "instructions": instructions,
        "servings": r.servings,
        "prepTime": r.prep_time,
        "cookTime": r.cook_time,
        "difficulty": r.difficulty,
        "tags": r.tags if isinstance(r.tags, list) else [],
        "isShared": r.is_shared,
        "version": r.version,
        "createdBy": str(r.created_by),
        "createdAt": r.created_at.isoformat() if r.created_at else None,
        "updatedAt": r.updated_at.isoformat() if r.updated_at else None,
    }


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
    empty_response = {
        "recipes": [],
        "pagination": {"page": page, "limit": limit, "total": 0, "pages": 0},
    }
    try:
        q = db.query(Recipe).filter(Recipe.organization_id == organization_id)
        if location_id:
            q = q.filter(Recipe.location_id == location_id)
        if search:
            s = f"%{search}%"
            q = q.filter(or_(Recipe.name.ilike(s), Recipe.description.ilike(s)))
        total = q.count()
    except Exception as e:
        logger.exception("list_recipes count failed: %s", e)
        return empty_response
    try:
        recipes = q.order_by(Recipe.created_at.desc()).offset(offset).limit(limit).all()
    except Exception as e:
        logger.warning("list_recipes order_by failed, retrying without order: %s", e)
        try:
            q2 = db.query(Recipe).filter(Recipe.organization_id == organization_id)
            if location_id:
                q2 = q2.filter(Recipe.location_id == location_id)
            if search:
                s = f"%{search}%"
                q2 = q2.filter(or_(Recipe.name.ilike(s), Recipe.description.ilike(s)))
            recipes = q2.offset(offset).limit(limit).all()
        except Exception as e2:
            logger.exception("list_recipes fallback query failed: %s", e2)
            return {
                "recipes": [],
                "pagination": {"page": page, "limit": limit, "total": 0, "pages": 0},
            }
    out = []
    for r in recipes:
        try:
            out.append(_recipe_list_item(r))
        except Exception as e:
            logger.warning("_recipe_list_item failed for recipe %s: %s", getattr(r, "id", "?"), e)
    return {
        "recipes": out,
        "pagination": {
            "page": page,
            "limit": limit,
            "total": total,
            "pages": (total + limit - 1) // limit if limit else 0,
        },
    }


def get_recipe(db: Session, recipe_id: UUID, organization_id: UUID) -> dict:
    r = (
        db.query(Recipe)
        .filter(Recipe.id == recipe_id, Recipe.organization_id == organization_id)
        .first()
    )
    if not r:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Recipe not found")
    return _recipe_detail(r)


def create_recipe(
    db: Session,
    organization_id: UUID,
    created_by: UUID,
    name: str,
    ingredients: list[dict],
    instructions: list[str],
    description: str | None = None,
    location_id: UUID | None = None,
    servings: int = 1,
    prep_time: int | None = None,
    cook_time: int | None = None,
    difficulty: str | None = None,
    tags: list[str] | None = None,
    is_shared: bool = False,
) -> dict:
    name = name.strip()
    ingredients_json = [
        {"productId": str(i["product_id"]), "quantity": float(i["quantity"]), "unit": i["unit"], "notes": i.get("notes")}
        for i in ingredients
    ]
    instructions_json = [s.strip() for s in instructions if s and s.strip()]
    for ing in ingredients_json:
        product_id = ing["productId"]
        if isinstance(product_id, UUID):
            product_id = str(product_id)
        p = db.query(Product).filter(Product.id == product_id, Product.organization_id == organization_id).first()
        if not p:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Product {product_id} not found or not in organization",
            )
    r = Recipe(
        id=uuid4(),
        organization_id=organization_id,
        location_id=location_id,
        name=name,
        description=description.strip() if description else None,
        ingredients=ingredients_json,
        instructions=instructions_json,
        servings=servings,
        prep_time=prep_time,
        cook_time=cook_time,
        difficulty=difficulty,
        tags=tags or [],
        is_shared=is_shared,
        version=1,
        created_by=created_by,
    )
    db.add(r)
    db.commit()
    db.refresh(r)
    return _recipe_detail(r)


def update_recipe(
    db: Session,
    recipe_id: UUID,
    organization_id: UUID,
    version: int,
    name: str | None = None,
    description: str | None = None,
    location_id: UUID | None = None,
    ingredients: list[dict] | None = None,
    instructions: list[str] | None = None,
    servings: int | None = None,
    prep_time: int | None = None,
    cook_time: int | None = None,
    difficulty: str | None = None,
    tags: list[str] | None = None,
    is_shared: bool | None = None,
) -> dict:
    r = (
        db.query(Recipe)
        .filter(Recipe.id == recipe_id, Recipe.organization_id == organization_id)
        .first()
    )
    if not r:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Recipe not found")
    if r.version != version:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Recipe was modified by another user; refresh and try again",
        )
    if name is not None:
        r.name = name.strip()
    if description is not None:
        r.description = description.strip() or None
    if location_id is not None:
        r.location_id = location_id
    if ingredients is not None:
        r.ingredients = [
            {"productId": str(i["product_id"]), "quantity": float(i["quantity"]), "unit": i["unit"], "notes": i.get("notes")}
            for i in ingredients
        ]
        for ing in r.ingredients:
            product_id = ing["productId"]
            p = db.query(Product).filter(Product.id == product_id, Product.organization_id == organization_id).first()
            if not p:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail=f"Product {product_id} not found or not in organization",
                )
    if instructions is not None:
        r.instructions = [s.strip() for s in instructions if s and s.strip()]
    if servings is not None:
        r.servings = servings
    if prep_time is not None:
        r.prep_time = prep_time
    if cook_time is not None:
        r.cook_time = cook_time
    if difficulty is not None:
        r.difficulty = difficulty
    if tags is not None:
        r.tags = tags
    if is_shared is not None:
        r.is_shared = is_shared
    r.version += 1
    db.commit()
    db.refresh(r)
    return _recipe_detail(r)


def delete_recipe(db: Session, recipe_id: UUID, organization_id: UUID) -> None:
    r = (
        db.query(Recipe)
        .filter(Recipe.id == recipe_id, Recipe.organization_id == organization_id)
        .first()
    )
    if not r:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Recipe not found")
    db.delete(r)
    db.commit()


def copy_recipe(
    db: Session,
    recipe_id: UUID,
    organization_id: UUID,
    created_by: UUID,
    location_id: UUID | None = None,
) -> dict:
    """Create a copy of a recipe. Ingredients are kept as-is (temporarily defined);
    when editing, user can replace them with active ingredients available for the site."""
    r = (
        db.query(Recipe)
        .filter(Recipe.id == recipe_id, Recipe.organization_id == organization_id)
        .first()
    )
    if not r:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Recipe not found")
    ingredients = r.ingredients if isinstance(r.ingredients, list) else []
    instructions = r.instructions if isinstance(r.instructions, list) else []
    copy_name = (r.name or "").strip()
    if not copy_name.lower().startswith("copy of "):
        copy_name = f"Copy of {copy_name}"
    new_location_id = location_id if location_id is not None else r.location_id
    new_r = Recipe(
        id=uuid4(),
        organization_id=organization_id,
        location_id=new_location_id,
        name=copy_name,
        description=r.description,
        ingredients=[dict(ing) for ing in ingredients],
        instructions=list(instructions),
        servings=r.servings if r.servings is not None else 1,
        prep_time=r.prep_time,
        cook_time=r.cook_time,
        difficulty=r.difficulty,
        tags=list(r.tags) if r.tags else [],
        is_shared=False,
        version=1,
        created_by=created_by,
    )
    db.add(new_r)
    db.commit()
    db.refresh(new_r)
    return _recipe_detail(new_r)


def import_recipes_from_csv(
    db: Session,
    organization_id: UUID,
    created_by: UUID,
    content: bytes,
) -> dict:
    """Import recipes from CSV. Columns: name, description, servings, prep_time, cook_time, difficulty, instructions (pipe-separated steps)."""
    try:
        text = content.decode("utf-8-sig").strip()
    except UnicodeDecodeError:
        try:
            text = content.decode("utf-8").strip()
        except UnicodeDecodeError:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="File must be UTF-8 encoded",
            )
    if not text:
        return {"created": 0, "errors": [], "message": "File is empty"}
    reader = csv.DictReader(io.StringIO(text))
    if not reader.fieldnames:
        return {"created": 0, "errors": [], "message": "No header row"}
    fieldnames = [f.strip().lower().replace(" ", "_") for f in (reader.fieldnames or [])]
    if "name" not in fieldnames:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="CSV must have a 'name' column",
        )
    created = 0
    errors: list[dict] = []
    for row_num, row in enumerate(reader, start=2):
        raw = {k.strip().lower().replace(" ", "_"): v for k, v in row.items() if k}
        name = (raw.get("name") or "").strip()
        if not name:
            continue
        description = (raw.get("description") or "").strip() or None
        servings_raw = (raw.get("servings") or "1").strip()
        try:
            servings = int(servings_raw) if servings_raw else 1
        except ValueError:
            servings = 1
        prep_time = None
        if raw.get("prep_time"):
            try:
                prep_time = int((raw.get("prep_time") or "").strip())
            except (ValueError, TypeError):
                pass
        cook_time = None
        if raw.get("cook_time"):
            try:
                cook_time = int((raw.get("cook_time") or "").strip())
            except (ValueError, TypeError):
                pass
        difficulty = (raw.get("difficulty") or "").strip() or None
        instructions_str = (raw.get("instructions") or "").strip()
        instructions = [s.strip() for s in instructions_str.split("|") if s.strip()] if instructions_str else []
        try:
            r = Recipe(
                id=uuid4(),
                organization_id=organization_id,
                location_id=None,
                name=name,
                description=description,
                ingredients=[],
                instructions=instructions,
                servings=max(1, servings),
                prep_time=prep_time,
                cook_time=cook_time,
                difficulty=difficulty,
                tags=[],
                is_shared=False,
                version=1,
                created_by=created_by,
            )
            db.add(r)
            created += 1
        except Exception as e:
            errors.append({"row": row_num, "name": name, "error": str(e)})
    db.commit()
    return {
        "created": created,
        "errors": errors,
        "message": f"Created {created} recipe(s)" + (f"; {len(errors)} row(s) had errors" if errors else ""),
    }
