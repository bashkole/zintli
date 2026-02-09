from datetime import datetime
from decimal import Decimal
from uuid import UUID

from pydantic import BaseModel, Field


class OrderLineIn(BaseModel):
    product_id: UUID
    quantity: int = Field(..., ge=1)
    unit_price: Decimal = Field(..., ge=0)
    notes: str | None = None


class OrderLineOut(BaseModel):
    id: UUID
    order_id: UUID
    product_id: UUID
    quantity: int
    unit_price: Decimal
    total_price: Decimal
    notes: str | None

    model_config = {"from_attributes": True}


class OrderListOut(BaseModel):
    id: UUID
    order_number: str
    supplier_id: UUID
    location_id: UUID
    status: str
    total_amount: Decimal
    organization_id: UUID
    created_at: datetime

    model_config = {"from_attributes": True}


class OrderDetailOut(BaseModel):
    id: UUID
    order_number: str
    supplier_id: UUID
    location_id: UUID
    status: str
    total_amount: Decimal
    notes: str | None
    requested_by: UUID
    approved_by: UUID | None
    approved_at: datetime | None
    expected_date: datetime | None
    organization_id: UUID
    created_at: datetime
    updated_at: datetime | None
    order_lines: list[OrderLineOut]

    model_config = {"from_attributes": True}


class OrderCreate(BaseModel):
    supplier_id: UUID
    location_id: UUID
    notes: str | None = None
    expected_date: datetime | None = None
    order_lines: list[OrderLineIn] = Field(..., min_length=1)


class OrderUpdate(BaseModel):
    status: str | None = Field(None, pattern="^(PENDING|APPROVED|ORDERED|IN_TRANSIT|DELIVERED|CANCELLED)$")
    notes: str | None = None
    expected_date: datetime | None = None
    order_lines: list[OrderLineIn] | None = None
