from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, Field, field_validator


def _normalize_unit(v: str | None) -> str | None:
    """Normalize unit to lowercase (small caps) for consistency."""
    if v is None:
        return None
    s = (v or "").strip()
    return s.lower() if s else None


class ProductListOut(BaseModel):
    id: UUID
    name: str
    description: str | None
    category: str
    sku: str | None
    unit: str
    organization_id: UUID
    is_active: bool
    created_at: datetime

    model_config = {"from_attributes": True}


class ProductDetailOut(BaseModel):
    id: UUID
    name: str
    description: str | None
    category: str
    sku: str | None
    unit: str
    organization_id: UUID
    is_active: bool
    created_at: datetime
    updated_at: datetime | None

    model_config = {"from_attributes": True}


class ProductCreate(BaseModel):
    name: str = Field(..., min_length=1)
    description: str | None = None
    category: str = Field(..., min_length=1)
    sku: str | None = None
    unit: str = Field(..., min_length=1)
    barcode: str | None = None
    tax_type: str | None = None
    upc: str | None = None
    package_variants: list | None = None
    unit_equivalency: dict | None = None
    nutritional_info: dict | None = None
    pack_size: float | None = None
    cost_per_pack: float | None = None
    pack_unit: str | None = None
    preferred_unit: str | None = None
    preferred_supplier_id: UUID | None = None

    model_config = {"populate_by_name": True}

    @field_validator("unit", "pack_unit", "preferred_unit", mode="before")
    @classmethod
    def units_lowercase(cls, v: str | None) -> str | None:
        out = _normalize_unit(v)
        return out if out is not None else v

    @field_validator("pack_size", "cost_per_pack", mode="before")
    @classmethod
    def coerce_numeric(cls, v):  # noqa: ANN206
        if v is None:
            return None
        if isinstance(v, (int, float)):
            return float(v)
        try:
            return float(str(v).strip()) if str(v).strip() else None
        except (ValueError, TypeError):
            return None


class ProductUpdate(BaseModel):
    name: str | None = Field(None, min_length=1)
    description: str | None = None
    category: str | None = Field(None, min_length=1)
    sku: str | None = None
    unit: str | None = Field(None, min_length=1)
    is_active: bool | None = None
    barcode: str | None = None
    tax_type: str | None = None
    upc: str | None = None
    package_variants: list | None = None
    unit_equivalency: dict | None = None
    nutritional_info: dict | None = None
    pack_size: float | None = None
    cost_per_pack: float | None = None
    pack_unit: str | None = None
    preferred_unit: str | None = None
    preferred_supplier_id: UUID | None = None

    model_config = {"populate_by_name": True}

    @field_validator("unit", "pack_unit", "preferred_unit", mode="before")
    @classmethod
    def units_lowercase(cls, v: str | None) -> str | None:
        out = _normalize_unit(v)
        return out if out is not None else v

    @field_validator("pack_size", "cost_per_pack", mode="before")
    @classmethod
    def coerce_numeric(cls, v):  # noqa: ANN206
        if v is None:
            return None
        if isinstance(v, (int, float)):
            return float(v)
        try:
            return float(str(v).strip()) if str(v).strip() else None
        except (ValueError, TypeError):
            return None
