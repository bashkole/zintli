from sqlalchemy import Column, String, Boolean, DateTime, ForeignKey, Numeric, Text
from sqlalchemy.dialects.postgresql import UUID, JSON, INET
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from app.db.session import Base


class Product(Base):
    __tablename__ = "products"

    id = Column(UUID(as_uuid=True), primary_key=True)
    name = Column(String(255), nullable=False)
    description = Column(String(1000), nullable=True)
    category = Column(String(100), nullable=False)
    base_unit = Column("base_unit", String(50), nullable=False)
    is_global = Column("is_global", Boolean, default=False, nullable=False)
    is_active = Column(Boolean, default=True, nullable=False)
    
    # Locking fields
    is_locked = Column("is_locked", Boolean, default=False, nullable=False)
    locked_at = Column("locked_at", DateTime(timezone=True), nullable=True)
    locked_by = Column("locked_by", UUID(as_uuid=True), ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    locked_reason = Column("locked_reason", String(500), nullable=True)
    
    # Audit
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
    created_by = Column("created_by", UUID(as_uuid=True), ForeignKey("users.id", ondelete="RESTRICT"), nullable=False)
    
    # Legacy field (to be removed after migration)
    organization_id = Column(UUID(as_uuid=True), ForeignKey("organizations.id", ondelete="RESTRICT"), nullable=True)
    unit = Column(String(50), nullable=True)  # Migrated to base_unit
    sku = Column(String(100), unique=True, nullable=True)
    
    # Extra data for flexible product attributes
    extra_data = Column(JSON, nullable=True)

    # Relations
    supplier_products = relationship("SupplierProduct", back_populates="product")
    order_lines = relationship("OrderLine", back_populates="product")
    # delivery_lines = relationship("DeliveryLine", back_populates="product")  # TODO: DeliveryLine model not implemented yet
    # supplier_prices = relationship("SupplierPrice", back_populates="product")  # TODO: SupplierPrice model not implemented yet
    # stock_records = relationship("StockRecord", back_populates="product")  # TODO: StockRecord model not implemented yet
    # price_alerts = relationship("PriceAlert", back_populates="product")  # TODO: PriceAlert model not implemented yet
    # price_changes = relationship("PriceChange", back_populates="product")  # TODO: PriceChange model not implemented yet
    shopping_list_items = relationship("ShoppingListItem", back_populates="product")
    
    # New relations
    organization_variants = relationship("ProductOrganization", back_populates="product", cascade="all, delete-orphan")
    barcodes = relationship("ProductBarcode", back_populates="product", cascade="all, delete-orphan")
    unit_conversions = relationship("ProductUnitConversion", back_populates="product", cascade="all, delete-orphan")
    change_history = relationship("ProductChangeHistory", back_populates="product", cascade="all, delete-orphan")
    recipe_usages = relationship("RecipeIngredientUsage", back_populates="product", cascade="all, delete-orphan")
    location_allocations = relationship("LocationProduct", back_populates="product", cascade="all, delete-orphan")
    supplier_pricings = relationship("SupplierProductPricing", back_populates="product", cascade="all, delete-orphan")


class ProductOrganization(Base):
    """Organization-specific product settings and variants"""
    __tablename__ = "product_organizations"

    id = Column(UUID(as_uuid=True), primary_key=True)
    product_id = Column("product_id", UUID(as_uuid=True), ForeignKey("products.id", ondelete="CASCADE"), nullable=False)
    organization_id = Column("organization_id", UUID(as_uuid=True), ForeignKey("organizations.id", ondelete="CASCADE"), nullable=False)
    
    # Organization-specific overrides
    sku = Column(String(100), nullable=True)
    barcode = Column(String(100), nullable=True)
    preferred_unit = Column("preferred_unit", String(50), nullable=True)
    cost_per_pack = Column("cost_per_pack", Numeric(10, 4), nullable=True)
    pack_unit = Column("pack_unit", String(50), nullable=True)
    pack_size = Column("pack_size", Numeric(12, 4), nullable=True)
    is_active = Column("is_active", Boolean, default=True, nullable=False)
    
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    # Relations
    product = relationship("Product", back_populates="organization_variants")
    organization = relationship("Organization")


class ProductBarcode(Base):
    """Multiple barcodes per product with format/type support"""
    __tablename__ = "product_barcodes"

    id = Column(UUID(as_uuid=True), primary_key=True)
    product_id = Column("product_id", UUID(as_uuid=True), ForeignKey("products.id", ondelete="CASCADE"), nullable=False)
    organization_id = Column("organization_id", UUID(as_uuid=True), ForeignKey("organizations.id", ondelete="CASCADE"), nullable=True)
    
    barcode = Column(String(100), nullable=False)
    format = Column(String(20), nullable=False, default="UPC_A")  # UPC_A, EAN_13, CODE_128, etc.
    type = Column(String(20), nullable=False, default="PRIMARY")  # PRIMARY, SECONDARY, CASE, PALLET, INTERNAL
    is_active = Column("is_active", Boolean, default=True, nullable=False)
    
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    # Relations
    product = relationship("Product", back_populates="barcodes")


class ProductUnitConversion(Base):
    """Unit conversion factors per product/organization"""
    __tablename__ = "product_unit_conversions"

    id = Column(UUID(as_uuid=True), primary_key=True)
    product_id = Column("product_id", UUID(as_uuid=True), ForeignKey("products.id", ondelete="CASCADE"), nullable=False)
    organization_id = Column("organization_id", UUID(as_uuid=True), ForeignKey("organizations.id", ondelete="CASCADE"), nullable=True)
    
    from_unit = Column("from_unit", String(50), nullable=False)
    to_unit = Column("to_unit", String(50), nullable=False)
    factor = Column(Numeric(12, 6), nullable=False)  # e.g., 5.0 means 1 from_unit = 5 to_unit
    is_active = Column("is_active", Boolean, default=True, nullable=False)
    
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    # Relations
    product = relationship("Product", back_populates="unit_conversions")


class ProductChangeHistory(Base):
    """Audit trail for product changes (especially locked products)"""
    __tablename__ = "product_change_history"

    id = Column(UUID(as_uuid=True), primary_key=True, server_default=func.gen_random_uuid())
    product_id = Column("product_id", UUID(as_uuid=True), ForeignKey("products.id", ondelete="CASCADE"), nullable=False)
    changed_by = Column("changed_by", UUID(as_uuid=True), ForeignKey("users.id", ondelete="RESTRICT"), nullable=False)
    
    changed_at = Column(DateTime(timezone=True), server_default=func.now())
    field_changed = Column("field_changed", String(100), nullable=False)
    old_value = Column(Text, nullable=True)
    new_value = Column(Text, nullable=True)
    reason = Column(Text, nullable=True)  # Required for locked products
    ip_address = Column("ip_address", INET, nullable=True)

    # Relations
    product = relationship("Product", back_populates="change_history")

