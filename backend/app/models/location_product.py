from sqlalchemy import Column, String, Boolean, DateTime, ForeignKey, Text, UniqueConstraint
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from app.db.session import Base


class LocationProduct(Base):
    """Links products to specific locations within an organization.
    One product can only be allocated once per location (enforced by DB and model).
    """
    __tablename__ = "location_products"
    __table_args__ = (UniqueConstraint("location_id", "product_id", name="uq_location_products_location_product"),)

    id = Column(UUID(as_uuid=True), primary_key=True)
    location_id = Column(String(36), ForeignKey("locations.id", ondelete="CASCADE"), nullable=False)
    product_id = Column(UUID(as_uuid=True), ForeignKey("products.id", ondelete="CASCADE"), nullable=False)
    organization_id = Column(UUID(as_uuid=True), ForeignKey("organizations.id", ondelete="CASCADE"), nullable=False)
    added_by = Column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    added_at = Column(DateTime(timezone=True), server_default=func.now())
    is_active = Column(Boolean, default=True, nullable=False)
    notes = Column(Text, nullable=True)

    # Relations
    location = relationship("Location", back_populates="location_products")
    product = relationship("Product", back_populates="location_allocations")
    organization = relationship("Organization")
    added_by_user = relationship("User", foreign_keys=[added_by])