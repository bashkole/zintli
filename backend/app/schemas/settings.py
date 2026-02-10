from uuid import UUID
from pydantic import BaseModel, Field


class OrganizationOut(BaseModel):
    id: UUID
    name: str
    domain: str | None
    is_active: bool

    model_config = {"from_attributes": True}


class OrganizationUpdate(BaseModel):
    name: str | None = Field(None, min_length=1)
    domain: str | None = None
    logo_url: str | None = Field(None, alias="logoUrl")

    model_config = {"populate_by_name": True}


class ProfileOut(BaseModel):
    id: UUID
    email: str
    first_name: str
    last_name: str
    phone: str | None
    organization_id: UUID

    model_config = {"from_attributes": True}


class ProfileUpdate(BaseModel):
    first_name: str | None = Field(None, min_length=1, alias="firstName")
    last_name: str | None = Field(None, min_length=1, alias="lastName")
    phone: str | None = None

    model_config = {"populate_by_name": True}
