from sqlalchemy import Column, String, Boolean, DateTime, ForeignKey
from sqlalchemy.dialects.postgresql import UUID, JSON
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from app.db.session import Base


class Organization(Base):
    __tablename__ = "organizations"

    id = Column(UUID(as_uuid=True), primary_key=True)
    name = Column(String(255), unique=True, nullable=False)
    domain = Column(String(255), nullable=True)
    is_active = Column(Boolean, default=True, nullable=False)
    settings = Column(JSON, nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
    created_by = Column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="RESTRICT"), nullable=False)

    users = relationship("User", back_populates="organization", foreign_keys="User.organization_id")
    roles = relationship("Role", back_populates="organization")
    products = relationship("Product", back_populates="organization")
    shopping_lists = relationship("ShoppingList", back_populates="organization")
    recipes = relationship("Recipe", back_populates="organization")
    suppliers = relationship("Supplier", back_populates="organization")
    orders = relationship("Order", back_populates="organization")
