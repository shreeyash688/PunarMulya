from uuid import UUID
from datetime import datetime

from pydantic import BaseModel, ConfigDict


class MaterialEstimateCreate(BaseModel):

    scan_id: UUID

    material_name: str

    estimated_quantity: float | None = None

    quantity_unit: str = "kg"

    recovery_efficiency: float | None = None

    estimated_value: float | None = None

    currency: str = "INR"


class MaterialEstimateResponse(BaseModel):

    id: UUID

    scan_id: UUID

    material_name: str

    estimated_quantity: float | None

    quantity_unit: str

    recovery_efficiency: float | None

    estimated_value: float | None

    currency: str

    created_at: datetime

    model_config = ConfigDict(from_attributes=True)