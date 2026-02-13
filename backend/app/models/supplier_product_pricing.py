from sqlalchemy import Column, String, Boolean, DateTime, ForeignKey, Integer, Numeric, Text
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from app.db.session import Base


class SupplierProductPricing(Base):
    """Location-specific supplier pricing with history tracking"""
    __tablename__ = "supplier_product_pricings"

    id = Column(UUID(as_uuid=True), primary_key=True)
    supplier_id = Column(UUID(as_uuid=True), ForeignKey("suppliers.id", ondelete="CASCADE"), nullable=False)
    product_id = Column(UUID(as_uuid=True), ForeignKey("products.id", ondelete="CASCADE"), nullable=False)
    location_id = Column(String(36), ForeignKey("locations.id", ondelete="CASCADE"), nullable=True)
    price = Column(Numeric(10, 4), nullable=False)
    unit = Column(String(50), nullable=False)
    quantity = Column(Integer, default=1, nullable=False)
    unit_price = Column(Numeric(10, 4), nullable=False)
    effective_from = Column(DateTime(timezone=True), server_default=func.now())
    effective_until = Column(DateTime(timezone=True), nullable=True)
    is_active = Column(Boolean, default=True, nullable=False)
    source_type = Column(String(20), default="MANUAL", nullable=False)  # MANUAL, ORDER, CONTRACT, PROMO
    order_id = Column(UUID(as_uuid=True), ForeignKey("orders.id", ondelete="SET NULL"), nullable=True)
    created_by = Column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
    notes = Column(Text, nullable=True)

    # Relations
    supplier = relationship("Supplier", back_populates="product_pricings")
    product = relationship("Product", back_populates="supplier_pricings")
    location = relationship("Location", back_populates="supplier_pricings")
    created_by_user = relationship("User", foreign_keys=[created_by])
    order = relationship("Order", back_populates="pricing_records")