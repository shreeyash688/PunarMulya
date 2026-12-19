import uuid

from sqlalchemy import Column, String, DateTime, ForeignKey, Text, func
from sqlalchemy import Uuid

from app.database.connection import Base


class RecyclingRecord(Base):

    __tablename__ = "recycling_records"

    id = Column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)

    device_id = Column(
        Uuid(as_uuid=True),
        ForeignKey("devices.id"),
        nullable=False,
        index=True
    )

    recycler_id = Column(
        Uuid(as_uuid=True),
        ForeignKey("recyclers.id"),
        nullable=False,
        index=True
    )

    recycling_status = Column(
        String(30),
        default="pending",
        nullable=False
    )

    handover_date = Column(DateTime(timezone=True), nullable=True)

    certificate_url = Column(String(500), nullable=True)

    notes = Column(Text, nullable=True)

    created_at = Column(DateTime(timezone=True), server_default=func.now())