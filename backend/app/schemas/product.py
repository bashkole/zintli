from datetime import datetime
from decimal import Decimal
from uuid import UUID

from pydantic import BaseModel, Field, field_validator


def _normalize_unit(v: str | None) -> str | None:
    """Normalize unit to lowercase (small caps) for consistency."""
    if v is None:
        return None
    s = (v or "").strip()
    return s.lower() if s else None


class ProductBarcodeBase(BaseModel):
    barcode: str = Field(..., min_length=1, max_length=100)
    format: str = Field(default="UPC_A", pattern="^(UPC_A|UPC_E|EAN_13|EAN_8|CODE_128|CODE_39|QR_CODE|GS1_128|ITF_14)$")
    type: str = Field(default="PRIMARY", pattern="^(PRIMARY|SECONDARY|CASE|PALLET|INTERNAL)$")
    is_active: bool = True


class ProductBarcodeCreate(ProductBarcodeBase):
    organization_id: UUID | None = None  # None = global barcode


class ProductBarcodeOut(ProductBarcodeBase):
    id: UUID
    product_id: UUID
    organization_id: UUID | None
    created_at: datetime

    model_config = {"from_attributes": True}


class ProductUnitConversionBase(BaseModel):
    from_unit: str = Field(..., min_length=1, max_length=50)
    to_unit: str = Field(..., min_length=1, max_length=50)
    factor: Decimal = Field(..., gt=0)
    is_active: bool = True


class ProductUnitConversionCreate(ProductUnitConversionBase):
    organization_id: UUID | None = None  # None = global conversion


class ProductUnitConversionOut(ProductUnitConversionBase):
    id: UUID
    product_id: UUID
    organization_id: UUID | None
    created_at: datetime

    model_config = {"from_attributes": True}


class ProductOrganizationBase(BaseModel):
    sku: str | None = Field(None, max_length=100)
    barcode: str | None = Field(None, max_length=100)
    preferred_unit: str | None = Field(None, max_length=50)
    cost_per_pack: Decimal | None = Field(None, ge=0)
    pack_unit: str | None = Field(None, max_length=50)
    pack_size: Decimal | None = Field(None, gt=0)
    is_active: bool = True


class ProductOrganizationCreate(ProductOrganizationBase):
    organization_id: UUID


class ProductOrganizationOut(ProductOrganizationBase):
    id: UUID
    product_id: UUID
    organization_id: UUID
    created_at: datetime
    updated_at: datetime | None

    model_config = {"from_attributes": True}


class ProductChangeHistoryOut(BaseModel):
    id: UUID
    product_id: UUID
    changed_by: UUID
    changed_at: datetime
    field_changed: str
    old_value: str | None
    new_value: str | None
    reason: str | None

    model_config = {"from_attributes": True}


class ProductListOut(BaseModel):
    id: UUID
    name: str
    description: str | None
    category: str
    sku: str | None
    base_unit: str
    is_global: bool
    is_active: bool
    is_locked: bool
    locked_at: datetime | None
    locked_by: UUID | None
    locked_reason: str | None
    created_at: datetime

    model_config = {"from_attributes": True}


class ProductDetailOut(BaseModel):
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
    updated_at: datetime | None

    # Flattened pricing/supplier fields for UI compatibility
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
    
    # Organization-specific data (if requested with organization_id)
    organization_variant: ProductOrganizationOut | None = None
    barcodes: list[ProductBarcodeOut] = []
    unit_conversions: list[ProductUnitConversionOut] = []
    change_history: list[ProductChangeHistoryOut] = []

    model_config = {"from_attributes": True}


class ProductCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=255)
    description: str | None = Field(None, max_length=1000)
    category: str = Field(..., min_length=1, max_length=100)
    base_unit: str = Field(..., min_length=1, max_length=50)
    sku: str | None = Field(None, max_length=100)
    
    # Organization-specific data
    # Optional: if omitted, backend derives from authenticated user's org context
    organization_id: UUID | None = None
    preferred_unit: str | None = Field(None, max_length=50)
    cost_per_pack: Decimal | None = Field(None, ge=0)
    pack_unit: str | None = Field(None, max_length=50)
    pack_size: Decimal | None = Field(None, gt=0)
    yield_percent: Decimal | None = Field(None, ge=0, le=100)
    preferred_supplier_id: UUID | None = None
    
    # Location allocation options
    supplier_id: UUID | None = Field(None, description="Auto-allocate to all locations using this supplier")
    location_ids: list[UUID] = Field(default_factory=list, description="Explicitly allocate to these location IDs")
    
    # Optional barcodes
    barcodes: list[ProductBarcodeCreate] = []
    
    # Optional unit conversions
    unit_conversions: list[ProductUnitConversionCreate] = []
    package_variants: list[dict] = []

    model_config = {"populate_by_name": True}

    @field_validator("base_unit", "preferred_unit", "pack_unit", mode="before")
    @classmethod
    def units_lowercase(cls, v: str | None) -> str | None:
        out = _normalize_unit(v)
        return out if out is not None else v


class ProductUpdate(BaseModel):
    name: str | None = Field(None, min_length=1, max_length=255)
    description: str | None = Field(None, max_length=1000)
    category: str | None = Field(None, min_length=1, max_length=100)
    base_unit: str | None = Field(None, min_length=1, max_length=50)
    sku: str | None = Field(None, max_length=100)
    barcode: str | None = Field(None, max_length=100)
    barcodes: list[ProductBarcodeCreate] | None = None
    package_variants: list[dict] | None = None
    is_active: bool | None = None
    
    # Organization-specific updates
    preferred_unit: str | None = Field(None, max_length=50)
    cost_per_pack: Decimal | None = Field(None, ge=0)
    pack_unit: str | None = Field(None, max_length=50)
    pack_size: Decimal | None = Field(None, gt=0)
    yield_percent: Decimal | None = Field(None, ge=0, le=100)
    preferred_supplier_id: UUID | None = None
    
    # Required when editing locked products (super admin only)
    edit_reason: str | None = Field(None, max_length=500)

    model_config = {"populate_by_name": True}

    @field_validator("base_unit", "preferred_unit", "pack_unit", mode="before")
    @classmethod
    def units_lowercase(cls, v: str | None) -> str | None:
        out = _normalize_unit(v)
        return out if out is not None else v


class ProductUnlockRequest(BaseModel):
    reason: str = Field(..., min_length=1, max_length=500)


class ProductLockRequest(BaseModel):
    reason: str | None = Field(None, max_length=500)


class ProductSearchFilters(BaseModel):
    organization_id: UUID | None = None
    category: str | None = None
    is_active: bool | None = None
    is_locked: bool | None = None
    search: str | None = None