from sqlalchemy import Column, String, Boolean, DateTime, ForeignKey
from sqlalchemy.dialects.postgresql import UUID, JSON
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from app.db.session import Base


class Location(Base):
    __tablename__ = "locations"

    # Use String to match DB column (may be TEXT in legacy/Django schemas); UUID would cause text=uuid errors
    id = Column(String(36), primary_key=True)
    name = Column(String(255), nullable=False)
    address = Column(JSON, nullable=False)
    is_active = Column(Boolean, default=True, nullable=False)
    settings = Column(JSON, nullable=True)
    organization_id = Column(UUID(as_uuid=True), ForeignKey("organizations.id", ondelete="RESTRICT"), nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
    created_by = Column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="RESTRICT"), nullable=True)

    organization = relationship("Organization", back_populates="locations")
    user_assignments = relationship("UserLocationAssignment", back_populates="location")
    shopping_lists = relationship("ShoppingList", back_populates="location")
    recipes = relationship("Recipe", back_populates="location")
    supplier_accounts = relationship("SupplierAccount", back_populates="location")
    orders = relationship("Order", back_populates="location")
    location_products = relationship("LocationProduct", back_populates="location", cascade="all, delete-orphan")
    supplier_pricings = relationship("SupplierProductPricing", back_populates="location", cascade="all, delete-orphan")
