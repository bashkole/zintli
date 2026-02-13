from datetime import datetime
from decimal import Decimal
from typing import Optional
from uuid import UUID
from pydantic import BaseModel, ConfigDict


class SupplierProductPricingBase(BaseModel):
    supplier_id: UUID
    product_id: UUID
    location_id: Optional[str] = None
    price: Decimal
    unit: str
    quantity: int = 1
    unit_price: Decimal
    effective_from: Optional[datetime] = None
    source_type: str = "MANUAL"  # MANUAL, ORDER, CONTRACT, PROMO
    order_id: Optional[UUID] = None
    notes: Optional[str] = None


class SupplierProductPricingCreate(SupplierProductPricingBase):
    pass


class SupplierProductPricingUpdate(BaseModel):
    price: Optional[Decimal] = None
    unit: Optional[str] = None
    quantity: Optional[int] = None
    unit_price: Optional[Decimal] = None
    notes: Optional[str] = None


class SupplierProductPricingResponse(SupplierProductPricingBase):
    id: UUID
    effective_until: Optional[datetime]
    is_active: bool
    created_by: Optional[UUID]
    created_at: datetime
    updated_at: Optional[datetime]
    
    model_config = ConfigDict(from_attributes=True)


class SupplierProductPricingWithDetails(SupplierProductPricingResponse):
    supplier_name: Optional[str] = None
    product_name: Optional[str] = None
    location_name: Optional[str] = None
    created_by_name: Optional[str] = None
    order_number: Optional[str] = None


class PricingHistoryFilter(BaseModel):
    supplier_id: Optional[UUID] = None
    product_id: Optional[UUID] = None
    location_id: Optional[str] = None
    source_type: Optional[str] = None
    effective_from: Optional[datetime] = None
    effective_to: Optional[datetime] = None