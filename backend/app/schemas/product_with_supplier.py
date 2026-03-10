from datetime import datetime
from decimal import Decimal
from uuid import UUID

from pydantic import BaseModel, Field


class SupplierProductInfo(BaseModel):
    """Supplier-specific product information"""
    supplier_id: UUID
    supplier_name: str | None = None
    supplier_sku: str | None = None
    price: Decimal
    unit: str
    quantity: int
    unit_price: Decimal
    is_available: bool


class ProductWithSupplierOut(BaseModel):
    """Product with supplier information for ingredient lists"""
    id: UUID
    name: str
    description: str | None
    category: str
    sku: str | None
    barcode: str | None = None
    base_unit: str
    is_global: bool
    is_active: bool
    is_locked: bool
    locked_at: datetime | None
    locked_by: UUID | None
    locked_reason: str | None
    created_at: datetime
    
    # Pricing / pack data (used by web/mobile ingredient screens)
    pack_size: Decimal | None = None
    cost_per_pack: Decimal | None = None
    calculated_unit_cost: Decimal | None = None
    usable_unit_cost: Decimal | None = None
    yield_percent: Decimal | None = None
    pack_unit: str | None = None
    preferred_unit: str | None = None
    preferred_supplier_id: UUID | None = None
    preferred_supplier: dict | None = None
    package_variants: list[dict] = []
    
    # Supplier information
    suppliers: list[SupplierProductInfo] = []
    
    # Organization-specific data
    organization_variant: dict | None = None

    model_config = {"from_attributes": True}