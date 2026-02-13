from datetime import datetime
from typing import Any
from uuid import UUID

from pydantic import BaseModel, EmailStr, Field


class LoginRequest(BaseModel):
    email: str
    password: str


class RefreshRequest(BaseModel):
    refreshToken: str = Field(..., alias="refreshToken")

    model_config = {"populate_by_name": True}


class LogoutRequest(BaseModel):
    refreshToken: str | None = Field(None, alias="refreshToken")

    model_config = {"populate_by_name": True}


class RequestPasswordResetRequest(BaseModel):
    email: str


class ResetPasswordRequest(BaseModel):
    token: str
    password: str = Field(..., alias="newPassword")

    model_config = {"populate_by_name": True}


class VerifyEmailRequest(BaseModel):
    token: str


class SignupRequest(BaseModel):
    organizationName: str = Field(..., alias="organizationName")
    email: str
    firstName: str | None = Field(None, alias="firstName")
    lastName: str | None = Field(None, alias="lastName")

    model_config = {"populate_by_name": True}


class OrganizationOut(BaseModel):
    id: UUID
    name: str
    is_active: bool

    model_config = {"from_attributes": True}


class RoleOut(BaseModel):
    id: UUID
    name: str
    description: str | None

    model_config = {"from_attributes": True}


class UserOut(BaseModel):
    id: UUID
    email: str
    firstName: str = Field(..., alias="first_name")
    lastName: str = Field(..., alias="last_name")
    organization: OrganizationOut | None = None
    role: RoleOut | None = None
    emailVerified: bool = Field(..., alias="email_verified")
    lastLoginAt: datetime | None = Field(None, alias="last_login_at")

    model_config = {"from_attributes": True, "populate_by_name": True}


class TokensOut(BaseModel):
    accessToken: str = Field(..., alias="access_token")
    refreshToken: str = Field(..., alias="refresh_token")
    expiresIn: str = Field(..., alias="expires_in")

    model_config = {"populate_by_name": True}


class AuthResponse(BaseModel):
    user: UserOut
    tokens: TokensOut

    model_config = {"populate_by_name": True}


class RefreshResponse(BaseModel):
    user: UserOut
    tokens: TokensOut

    model_config = {"populate_by_name": True}
