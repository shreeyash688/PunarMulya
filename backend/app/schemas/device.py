from uuid import UUID
from datetime import datetime

from pydantic import BaseModel, ConfigDict


class DeviceCreate(BaseModel):

    device_name: str

    category: str

    brand: str | None = None

    model: str | None = None

    condition: str

    estimated_weight: float | None = None


class DeviceResponse(BaseModel):

    id: UUID

    user_id: UUID

    device_name: str

    category: str

    brand: str | None

    model: str | None

    condition: str

    estimated_weight: float | None

    status: str

    created_at: datetime

    model_config = ConfigDict(from_attributes=True)