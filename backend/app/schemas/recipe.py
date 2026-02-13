from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, Field, field_validator


class RecipeIngredientIn(BaseModel):
    product_id: UUID
    quantity: float = Field(..., gt=0)
    unit: str = Field(..., min_length=1)
    notes: str | None = None

    @field_validator("unit", mode="before")
    @classmethod
    def unit_lowercase(cls, v: str) -> str:
        if v is None:
            return v
        s = (v or "").strip().lower()
        return s if s else v


class RecipeListOut(BaseModel):
    id: UUID
    name: str
    description: str | None
    organization_id: UUID
    location_id: UUID | None
    recipe_type: str  # BATCH, MENU_ITEM, PREP
    servings: int
    version: int
    created_at: datetime

    model_config = {"from_attributes": True}


class RecipeDetailOut(BaseModel):
    id: UUID
    name: str
    description: str | None
    organization_id: UUID
    location_id: UUID | None
    ingredients: list[dict]
    instructions: list[str]
    servings: int
    prep_time: int | None
    cook_time: int | None
    difficulty: str | None
    tags: list[str]
    is_shared: bool
    recipe_type: str  # BATCH, MENU_ITEM, PREP
    version: int
    created_by: UUID
    created_at: datetime
    updated_at: datetime | None

    model_config = {"from_attributes": True}


class RecipeSubRecipeIn(BaseModel):
    """A recipe used as an ingredient (sub-recipe)"""
    sub_recipe_id: UUID
    quantity: float = Field(..., gt=0)
    unit: str = Field(..., min_length=1)
    notes: str | None = None


class RecipeSubRecipeOut(BaseModel):
    id: UUID
    recipe_id: UUID
    sub_recipe_id: UUID
    sub_recipe_name: str
    quantity: float
    unit: str
    notes: str | None = None
    is_active: bool
    created_at: datetime

    model_config = {"from_attributes": True}


class RecipeCreate(BaseModel):
    organization_id: UUID | None = Field(None, description="Organization for the recipe; must be the current user's organization")
    name: str = Field(..., min_length=1)
    description: str | None = None
    location_id: UUID | None = None
    ingredients: list[RecipeIngredientIn] = Field(default_factory=list)
    sub_recipes: list[RecipeSubRecipeIn] = Field(default_factory=list, description="Other recipes used as ingredients")
    instructions: list[str] = Field(default_factory=list)
    servings: int = Field(1, ge=1)
    prep_time: int | None = Field(None, ge=0)
    cook_time: int | None = Field(None, ge=0)
    difficulty: str | None = Field(None, pattern="^(EASY|MEDIUM|HARD)$")
    tags: list[str] = Field(default_factory=list)
    is_shared: bool = False
    recipe_type: str = Field(default="MENU_ITEM", pattern="^(BATCH|MENU_ITEM|PREP)$")
    
    # Fields for recipes that can be used as ingredients
    is_ingredient: bool = False
    yield_quantity: float | None = Field(None, gt=0)
    yield_unit: str | None = Field(None, max_length=50)


class RecipeCopyBody(BaseModel):
    """Optional target site for the copy. Omit to keep the same site as the source."""
    location_id: UUID | None = None


class RecipeUpdate(BaseModel):
    name: str | None = Field(None, min_length=1)
    description: str | None = None
    location_id: UUID | None = None
    ingredients: list[RecipeIngredientIn] | None = None
    sub_recipes: list[RecipeSubRecipeIn] | None = Field(None, description="Other recipes used as ingredients")
    instructions: list[str] | None = None
    servings: int | None = Field(None, ge=1)
    prep_time: int | None = Field(None, ge=0)
    cook_time: int | None = Field(None, ge=0)
    difficulty: str | None = Field(None, pattern="^(EASY|MEDIUM|HARD)$")
    tags: list[str] | None = None
    is_shared: bool | None = None
    recipe_type: str | None = Field(None, pattern="^(BATCH|MENU_ITEM|PREP)$")
    
    # Fields for recipes that can be used as ingredients
    is_ingredient: bool | None = None
    yield_quantity: float | None = Field(None, gt=0)
    yield_unit: str | None = Field(None, max_length=50)
    
    version: int = Field(..., ge=1)
