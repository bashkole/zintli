from sqlalchemy import Column, String, Boolean, DateTime, ForeignKey, Integer, Numeric
from sqlalchemy.dialects.postgresql import UUID, JSON
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from app.db.session import Base


class Supplier(Base):
    __tablename__ = "suppliers"

    id = Column(UUID(as_uuid=True), primary_key=True)
    name = Column(String(255), nullable=False)
    contact_person = Column(String(255), nullable=True)
    email = Column(String(255), nullable=True)
    phone = Column(String(50), nullable=True)
    address = Column(JSON, nullable=True)
    
    # Removed: organization_id (now global with org-specific accounts)
    # Legacy field for migration
    organization_id = Column(UUID(as_uuid=True), ForeignKey("organizations.id", ondelete="RESTRICT"), nullable=True)
    
    # New: Global/shared supplier support
    is_global = Column(Boolean, default=False, nullable=False)
    supplier_type = Column(String(20), default="EXTERNAL", nullable=False)  # EXTERNAL, INTERNAL, CONTRACT
    
    is_active = Column(Boolean, default=True, nullable=False)
    notes = Column(String(2000), nullable=True)
    description = Column(String(2000), nullable=True)
    logo_uri = Column(String(500), nullable=True)
    opening_hours = Column(JSON, nullable=True)
    color = Column(String(7), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    # Relations
    organization = relationship("Organization", back_populates="suppliers")
    accounts = relationship("SupplierAccount", back_populates="supplier", cascade="all, delete-orphan")
    orders = relationship("Order", back_populates="supplier")
    # deliveries = relationship("Delivery", back_populates="supplier")  # TODO: Delivery model not implemented yet
    # invoices = relationship("Invoice", back_populates="supplier")  # TODO: Invoice model not implemented yet
    # price_changes = relationship("PriceChange", back_populates="supplier")  # TODO: PriceChange model not implemented yet
    # performance_metrics = relationship("PerformanceMetric", back_populates="supplier")  # TODO: PerformanceMetric model not implemented yet
    # supplier_prices = relationship("SupplierPrice", back_populates="supplier")  # TODO: SupplierPrice model not implemented yet
    # price_alerts = relationship("PriceAlert", back_populates="supplier")  # TODO: PriceAlert model not implemented yet
    supplier_products = relationship("SupplierProduct", back_populates="supplier")
    product_pricings = relationship("SupplierProductPricing", back_populates="supplier", cascade="all, delete-orphan")


class SupplierAccount(Base):
    __tablename__ = "supplier_accounts"

    id = Column(UUID(as_uuid=True), primary_key=True)
    supplier_id = Column(UUID(as_uuid=True), ForeignKey("suppliers.id", ondelete="CASCADE"), nullable=False)
    organization_id = Column(UUID(as_uuid=True), ForeignKey("organizations.id", ondelete="CASCADE"), nullable=False)
    # location_id matches database TEXT type (not UUID) to avoid text=uuid errors
    # locations.id is String(36) in the Location model
    location_id = Column(String(36), ForeignKey("locations.id", ondelete="CASCADE"), nullable=False)
    account_number = Column(String(100), nullable=True)
    barcode_encoding = Column(String(50), nullable=True)  # e.g., "GS1-128", "CODE128"
    credit_terms = Column(String(255), nullable=True)
    is_active = Column(Boolean, default=True, nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    # Relations
    supplier = relationship("Supplier", back_populates="accounts")
    location = relationship("Location", back_populates="supplier_accounts")


class SupplierProduct(Base):
    """Links suppliers to products with supplier-specific details"""
    __tablename__ = "supplier_products"

    id = Column(UUID(as_uuid=True), primary_key=True)
    supplier_id = Column(UUID(as_uuid=True), ForeignKey("suppliers.id", ondelete="CASCADE"), nullable=False)
    product_id = Column(UUID(as_uuid=True), ForeignKey("products.id", ondelete="CASCADE"), nullable=False)
    supplier_sku = Column(String(100), nullable=True)
    price = Column(Numeric(10, 4), nullable=False)
    unit = Column(String(50), nullable=False)
    quantity = Column(Integer, nullable=False)
    unit_price = Column(Numeric(10, 4), nullable=False)
    is_available = Column(Boolean, default=True, nullable=False)
    last_updated = Column(DateTime(timezone=True), server_default=func.now())
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    # Relations
    supplier = relationship("Supplier", back_populates="supplier_products")
    product = relationship("Product", back_populates="supplier_products")