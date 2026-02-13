from sqlalchemy import Column, String, Boolean, DateTime, ForeignKey, Integer, Numeric
from sqlalchemy.dialects.postgresql import UUID, JSON
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from app.db.session import Base


class Recipe(Base):
    __tablename__ = "recipes"

    id = Column(UUID(as_uuid=True), primary_key=True)
    organization_id = Column(UUID(as_uuid=True), ForeignKey("organizations.id", ondelete="RESTRICT"), nullable=False)
    location_id = Column(UUID(as_uuid=True), ForeignKey("locations.id", ondelete="RESTRICT"), nullable=True)
    name = Column(String(255), nullable=False)
    description = Column(String(1000), nullable=True)
    
    # Ingredients stored as JSON: [{product_id, quantity, unit, notes}]
    ingredients = Column(JSON, nullable=False)
    
    # Instructions stored as JSON array of strings
    instructions = Column(JSON, nullable=False)
    
    servings = Column(Integer, default=1, nullable=False)
    prep_time = Column(Integer, nullable=True)
    cook_time = Column(Integer, nullable=True)
    difficulty = Column(String(20), nullable=True)  # EASY, MEDIUM, HARD
    tags = Column(JSON, default="[]", nullable=False)
    is_shared = Column(Boolean, default=False, nullable=False)
    
    # New: Recipe type for locking logic
    recipe_type = Column(String(20), default="MENU_ITEM", nullable=False)  # BATCH, MENU_ITEM, PREP
    
    # New: Can this recipe be used as an ingredient in other recipes?
    is_ingredient = Column(Boolean, default=False, nullable=False)
    
    # New: If used as ingredient, what's the yield quantity and unit?
    yield_quantity = Column(Numeric(12, 4), nullable=True)
    yield_unit = Column(String(50), nullable=True)
    
    version = Column(Integer, default=1, nullable=False)
    created_by = Column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="RESTRICT"), nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    # Relations
    organization = relationship("Organization", back_populates="recipes")
    location = relationship("Location", back_populates="recipes")
    creator = relationship("User", back_populates="created_recipes")
    
    # New: Track which products are used in this recipe
    ingredient_usages = relationship("RecipeIngredientUsage", back_populates="recipe", cascade="all, delete-orphan")
    
    # New: Track which recipes use this recipe as an ingredient
    used_in_recipes = relationship("RecipeSubRecipe", foreign_keys="RecipeSubRecipe.sub_recipe_id", back_populates="sub_recipe", cascade="all, delete-orphan")
    
    # New: Track which sub-recipes this recipe uses
    sub_recipes = relationship("RecipeSubRecipe", foreign_keys="RecipeSubRecipe.recipe_id", back_populates="recipe", cascade="all, delete-orphan")


class RecipeIngredientUsage(Base):
    """Tracks which products are used in which recipes for locking decisions"""
    __tablename__ = "recipe_ingredient_usages"

    id = Column(UUID(as_uuid=True), primary_key=True)
    product_id = Column(UUID(as_uuid=True), ForeignKey("products.id", ondelete="CASCADE"), nullable=False)
    recipe_id = Column(UUID(as_uuid=True), ForeignKey("recipes.id", ondelete="CASCADE"), nullable=False)
    quantity = Column(Numeric(12, 4), nullable=False)
    unit = Column(String(50), nullable=False)
    is_active = Column(Boolean, default=True, nullable=False)

    # Relations
    product = relationship("Product", back_populates="recipe_usages")
    recipe = relationship("Recipe", back_populates="ingredient_usages")


class RecipeSubRecipe(Base):
    """
    Tracks which recipes use other recipes as ingredients (sub-recipes).
    This enables batch recipes to be used as ingredients in menu items.
    """
    __tablename__ = "recipe_sub_recipes"

    id = Column(UUID(as_uuid=True), primary_key=True)
    recipe_id = Column(UUID(as_uuid=True), ForeignKey("recipes.id", ondelete="CASCADE"), nullable=False)  # Parent recipe
    sub_recipe_id = Column(UUID(as_uuid=True), ForeignKey("recipes.id", ondelete="CASCADE"), nullable=False)  # Recipe used as ingredient
    quantity = Column(Numeric(12, 4), nullable=False)
    unit = Column(String(50), nullable=False)  # Unit of measurement (e.g., "batch", "portion", "cup")
    notes = Column(String(500), nullable=True)
    is_active = Column(Boolean, default=True, nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    # Relations
    recipe = relationship("Recipe", foreign_keys=[recipe_id], back_populates="sub_recipes")
    sub_recipe = relationship("Recipe", foreign_keys=[sub_recipe_id], back_populates="used_in_recipes")