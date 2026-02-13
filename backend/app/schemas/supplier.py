from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, Field


class SupplierAccountOut(BaseModel):
    id: UUID
    supplier_id: UUID
    location_id: UUID
    account_number: str | None
    credit_terms: str | None
    is_active: bool
    created_at: datetime
    updated_at: datetime | None

    model_config = {"from_attributes": True}


class SupplierAccountCreate(BaseModel):
    location_id: UUID
    account_number: str | None = None
    credit_terms: str | None = None
    is_active: bool = True


class SupplierAccountUpdate(BaseModel):
    account_number: str | None = None
    credit_terms: str | None = None
    is_active: bool | None = None


class SupplierListOut(BaseModel):
    id: UUID
    name: str
    contact_person: str | None
    email: str | None
    phone: str | None
    organization_id: UUID
    is_active: bool
    color: str | None = None
    created_at: datetime

    model_config = {"from_attributes": True}


class SupplierDetailOut(BaseModel):
    id: UUID
    name: str
    contact_person: str | None
    email: str | None
    phone: str | None
    address: dict | None
    organization_id: UUID
    is_active: bool
    notes: str | None
    description: str | None
    logo_uri: str | None
    opening_hours: dict | None = None
    color: str | None = None
    created_at: datetime
    updated_at: datetime | None
    accounts: list[SupplierAccountOut]

    model_config = {"from_attributes": True}


class SupplierCreate(BaseModel):
    name: str = Field(..., min_length=1)
    contact_person: str | None = None
    email: str | None = None
    phone: str | None = None
    address: dict | None = None
    notes: str | None = None
    description: str | None = None
    is_active: bool = True
    opening_hours: dict | None = None
    logo_uri: str | None = None
    color: str | None = None


class SupplierUpdate(BaseModel):
    name: str | None = Field(None, min_length=1)
    contact_person: str | None = None
    email: str | None = None
    phone: str | None = None
    address: dict | None = None
    notes: str | None = None
    description: str | None = None
    is_active: bool | None = None
    opening_hours: dict | None = None
    logo_uri: str | None = None
    color: str | None = None
