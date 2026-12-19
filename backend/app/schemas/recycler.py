from uuid import UUID
from datetime import datetime

from pydantic import BaseModel, ConfigDict, EmailStr


class RecyclerCreate(BaseModel):

    name: str

    address: str

    city: str

    state: str

    pincode: str | None = None

    contact_number: str | None = None

    email: EmailStr | None = None

    latitude: float | None = None

    longitude: float | None = None


class RecyclerResponse(BaseModel):

    id: UUID

    name: str

    address: str

    city: str

    state: str

    pincode: str | None

    contact_number: str | None

    email: EmailStr | None

    latitude: float | None

    longitude: float | None

    is_verified: bool

    created_at: datetime

    model_config = ConfigDict(from_attributes=True)