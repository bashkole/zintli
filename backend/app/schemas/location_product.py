from datetime import datetime
from typing import Optional
from uuid import UUID
from pydantic import BaseModel, ConfigDict


class LocationProductBase(BaseModel):
    location_id: str
    product_id: UUID
    organization_id: UUID
    is_active: bool = True
    notes: Optional[str] = None


class LocationProductCreate(LocationProductBase):
    pass


class LocationProductUpdate(BaseModel):
    is_active: Optional[bool] = None
    notes: Optional[str] = None


class LocationProductResponse(LocationProductBase):
    id: UUID
    added_by: Optional[UUID]
    added_at: datetime
    
    model_config = ConfigDict(from_attributes=True)


class LocationProductWithDetails(LocationProductResponse):
    product_name: Optional[str] = None
    product_category: Optional[str] = None
    product_base_unit: Optional[str] = None
    added_by_name: Optional[str] = None