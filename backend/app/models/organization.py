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

    # Relations
    creator = relationship("User", back_populates="created_organizations", foreign_keys=[created_by])
    
    # Legacy: direct user relationship (to be removed after migration)
    users = relationship("User", back_populates="organization", foreign_keys="User.organization_id")
    
    # New: Many-to-many users
    user_organizations = relationship("UserOrganization", back_populates="organization", cascade="all, delete-orphan")
    
    # New: Organization-specific product variants
    product_variants = relationship("ProductOrganization", back_populates="organization", cascade="all, delete-orphan")
    
    # Other relations
    locations = relationship("Location", back_populates="organization")
    recipes = relationship("Recipe", back_populates="organization")
    roles = relationship("Role", back_populates="organization")
    suppliers = relationship("Supplier", back_populates="organization")  # Legacy
    orders = relationship("Order", back_populates="organization")
    # deliveries = relationship("Delivery", back_populates="organization")  # TODO: Delivery model not implemented yet
    # invoices = relationship("Invoice", back_populates="organization")  # TODO: Invoice model not implemented yet
    # credit_notes = relationship("CreditNote", back_populates="organization")  # TODO: CreditNote model not implemented yet
    # price_changes = relationship("PriceChange", back_populates="organization")  # TODO: PriceChange model not implemented yet
    # performance_metrics = relationship("PerformanceMetric", back_populates="organization")  # TODO: PerformanceMetric model not implemented yet
    # supplier_prices = relationship("SupplierPrice", back_populates="organization")  # TODO: SupplierPrice model not implemented yet
    # recipe_costs = relationship("RecipeCost", back_populates="organization")  # TODO: RecipeCost model not implemented yet
    # sales_uploads = relationship("SalesUpload", back_populates="organization")  # TODO: SalesUpload model not implemented yet
    # sales_records = relationship("SalesRecord", back_populates="organization")  # TODO: SalesRecord model not implemented yet
    # stock_uploads = relationship("StockUpload", back_populates="organization")  # TODO: StockUpload model not implemented yet
    # stock_records = relationship("StockRecord", back_populates="organization")  # TODO: StockRecord model not implemented yet
    # cost_reports = relationship("CostReport", back_populates="organization")  # TODO: CostReport model not implemented yet
    # price_alerts = relationship("PriceAlert", back_populates="organization")  # TODO: PriceAlert model not implemented yet
    shopping_lists = relationship("ShoppingList", back_populates="organization")
