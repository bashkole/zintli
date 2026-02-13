
from uuid import UUID
from pydantic import BaseModel, Field


class LocationOut(BaseModel):
    id: str | UUID
    name: str
    address: dict | str
    settings: dict | None = None
    phone: str | None = None
    email: str | None = None
    isActive: bool
    organizationId: UUID

    model_config = {"from_attributes": True}


class LocationCreate(BaseModel):
    name: str = Field(..., min_length=1)
    address: dict | str = Field(default_factory=dict)
    organization_id: UUID | None = Field(None, description="Organization ID (super user only)")
    user_ids: list[UUID] = Field(default_factory=list, description="User IDs to assign to this location (super user only)")


class LocationUpdate(BaseModel):
    name: str | None = Field(None, min_length=1)
    address: dict | str | None = None
    settings: dict | None = None
    phone: str | None = None
    email: str | None = None
    isActive: bool | None = None


class LocationUserOut(BaseModel):
    id: str | UUID
    user_id: str | UUID
    location_id: str | UUID
    is_active: bool
    assigned_at: str | None = None
    assigned_by: str | UUID | None = None
    user_name: str | None = None
    user_email: str | None = None
    user_role: str | None = None

    model_config = {"from_attributes": True}


class LocationSupplierOut(BaseModel):
    id: str | UUID
    supplier_id: str | UUID
    location_id: str | UUID
    account_number: str | None = None
    is_active: bool
    created_at: str | None = None
    supplier_name: str | None = None
    supplier_contact: str | None = None

    model_config = {"from_attributes": True}


class LocationUserAssignment(BaseModel):
    user_id: UUID
    is_active: bool = True
