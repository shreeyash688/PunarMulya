from uuid import UUID
from datetime import datetime

from pydantic import BaseModel, ConfigDict


class RecyclingRecordCreate(BaseModel):
    device_id: UUID
    recycler_id: UUID
    handover_date: datetime | None = None
    notes: str | None = None


class RecyclingRecordResponse(BaseModel):
    id: UUID
    device_id: UUID
    recycler_id: UUID
    recycling_status: str
    handover_date: datetime | None
    certificate_url: str | None
    notes: str | None
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class RecyclingStatusUpdate(BaseModel):
    recycling_status: str
    certificate_url: str | None = None