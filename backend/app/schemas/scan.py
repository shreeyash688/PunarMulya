from uuid import UUID
from datetime import datetime
from typing import Any

from pydantic import BaseModel, ConfigDict


class ScanCreate(BaseModel):

    device_id: UUID


class ScanResponse(BaseModel):

    id: UUID

    device_id: UUID

    scan_status: str

    model_version: str | None

    detection_results: Any | None

    error_message: str | None

    scanned_at: datetime

    model_config = ConfigDict(from_attributes=True)