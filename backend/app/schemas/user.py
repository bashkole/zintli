from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, EmailStr, Field


class RoleOut(BaseModel):
    id: UUID
    name: str
    description: str | None

    model_config = {"from_attributes": True}


class OrganizationOut(BaseModel):
    id: UUID
    name: str
    is_active: bool

    model_config = {"from_attributes": True}


class LocationAssignmentOut(BaseModel):
    id: UUID
    location_id: UUID
    assigned_at: datetime
    location_name: str | None = None

    model_config = {"from_attributes": True}


class UserListOut(BaseModel):
    id: UUID
    email: str
    first_name: str
    last_name: str
    is_active: bool
    email_verified: bool
    organization_id: UUID
    role_id: UUID
    created_at: datetime
    role: RoleOut | None = None
    organization: OrganizationOut | None = None

    model_config = {"from_attributes": True}


class UserDetailOut(BaseModel):
    id: UUID
    email: str
    first_name: str
    last_name: str
    phone: str | None
    is_active: bool
    email_verified: bool
    organization_id: UUID
    role_id: UUID
    created_at: datetime
    updated_at: datetime | None
    last_login_at: datetime | None
    role: RoleOut | None = None
    organization: OrganizationOut | None = None
    location_assignments: list[LocationAssignmentOut] = []

    model_config = {"from_attributes": True}


class UserCreate(BaseModel):
    email: EmailStr
    password: str | None = Field(None, min_length=8)
    first_name: str = Field(..., min_length=1)
    last_name: str = Field(..., min_length=1)
    phone: str | None = None
    role_id: UUID | None = None
    role_name: str | None = Field(None, alias="role_name")
    organization_id: UUID | None = Field(None, alias="organization_id")
    location_ids: list[UUID] = Field(default_factory=list, alias="locationIds")

    model_config = {"populate_by_name": True}


class UserUpdate(BaseModel):
    first_name: str | None = Field(None, min_length=1)
    last_name: str | None = Field(None, min_length=1)
    phone: str | None = None
    is_active: bool | None = None
    role_id: UUID | None = None
    organization_id: UUID | None = None
    location_ids: list[UUID] | None = Field(None, alias="locationIds")

    model_config = {"populate_by_name": True}


class LocationOut(BaseModel):
    id: UUID
    name: str
    address: dict
    is_active: bool
    organization_id: UUID

    model_config = {"from_attributes": True}
