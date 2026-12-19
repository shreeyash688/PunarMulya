import uuid

from sqlalchemy import Column, String, Float, DateTime, ForeignKey, func
from sqlalchemy import Uuid

from app.database.connection import Base


class MaterialEstimate(Base):

    __tablename__ = "material_estimates"

    id = Column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)

    scan_id = Column(
        Uuid(as_uuid=True),
        ForeignKey("scans.id"),
        nullable=False,
        index=True
    )

    material_name = Column(String(100), nullable=False)

    estimated_quantity = Column(Float, nullable=True)

    quantity_unit = Column(String(20), default="kg", nullable=False)

    recovery_efficiency = Column(Float, nullable=True)

    estimated_value = Column(Float, nullable=True)

    currency = Column(String(10), default="INR", nullable=False)

    created_at = Column(DateTime(timezone=True), server_default=func.now())