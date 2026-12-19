from uuid import UUID
from datetime import datetime

from pydantic import BaseModel, ConfigDict


class ScanImageCreate(BaseModel):

    scan_id: UUID

    image_url: str

    image_name: str | None = None


class ScanImageResponse(BaseModel):

    id: UUID

    scan_id: UUID

    image_url: str

    image_name: str | None

    created_at: datetime

    model_config = ConfigDict(from_attributes=True)