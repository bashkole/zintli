from datetime import datetime
from decimal import Decimal
from uuid import UUID

from pydantic import BaseModel, Field, field_validator


class ShoppingListItemOut(BaseModel):
    id: UUID
    shopping_list_id: UUID
    product_id: UUID
    quantity: Decimal
    unit: str
    notes: str | None
    checked: bool
    sort_order: int
    created_at: datetime

    model_config = {"from_attributes": True}


class ShoppingListItemCreate(BaseModel):
    product_id: UUID
    quantity: Decimal = Field(..., gt=0)
    unit: str = Field(..., min_length=1)
    notes: str | None = None

    model_config = {"populate_by_name": True}

    @field_validator("unit", mode="before")
    @classmethod
    def unit_lowercase(cls, v: str) -> str:
        if v is None:
            return v
        s = (v or "").strip().lower()
        return s if s else v


class ShoppingListItemUpdate(BaseModel):
    quantity: Decimal | None = Field(None, gt=0)
    unit: str | None = Field(None, min_length=1)
    notes: str | None = None
    checked: bool | None = None
    sort_order: int | None = None

    model_config = {"populate_by_name": True}

    @field_validator("unit", mode="before")
    @classmethod
    def unit_lowercase(cls, v: str | None) -> str | None:
        if v is None:
            return None
        s = (v or "").strip().lower()
        return s if s else None


class ShoppingListListOut(BaseModel):
    id: UUID
    name: str
    organization_id: UUID
    location_id: UUID | None
    created_by: UUID
    created_at: datetime
    updated_at: datetime | None

    model_config = {"from_attributes": True}


class ShoppingListDetailOut(BaseModel):
    id: UUID
    name: str
    organization_id: UUID
    location_id: UUID | None
    created_by: UUID
    created_at: datetime
    updated_at: datetime | None
    items: list[ShoppingListItemOut]

    model_config = {"from_attributes": True}


class ShoppingListCreate(BaseModel):
    name: str = Field(..., min_length=1)
    location_id: UUID | None = None

    model_config = {"populate_by_name": True}


class ShoppingListUpdate(BaseModel):
    name: str | None = Field(None, min_length=1)
    location_id: UUID | None = None

    model_config = {"populate_by_name": True}
