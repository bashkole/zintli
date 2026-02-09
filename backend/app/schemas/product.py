from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, Field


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

    model_config = {"populate_by_name": True}


class ProductUpdate(BaseModel):
    name: str | None = Field(None, min_length=1)
    description: str | None = None
    category: str | None = Field(None, min_length=1)
    sku: str | None = None
    unit: str | None = Field(None, min_length=1)
    is_active: bool | None = None

    model_config = {"populate_by_name": True}
