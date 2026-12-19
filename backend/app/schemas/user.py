from uuid import UUID
from datetime import datetime

from pydantic import BaseModel, ConfigDict, EmailStr


class UserProfileCreate(BaseModel):

    full_name: str


class UserResponse(BaseModel):

    id: UUID

    full_name: str

    email: EmailStr

    role: str

    is_active: bool

    created_at: datetime

    model_config = ConfigDict(from_attributes=True)