from uuid import UUID
from pydantic import BaseModel, Field


class LocationOut(BaseModel):
    id: UUID
    name: str
    address: dict | str
    isActive: bool
    organizationId: UUID

    model_config = {"from_attributes": True}


class LocationCreate(BaseModel):
    name: str = Field(..., min_length=1)
    address: dict | str = Field(default_factory=dict)


class LocationUpdate(BaseModel):
    name: str | None = Field(None, min_length=1)
    address: dict | str | None = None
    isActive: bool | None = None
