import uuid

from sqlalchemy import Column, String, DateTime, ForeignKey, JSON, Text, func
from sqlalchemy import Uuid

from app.database.connection import Base


class Scan(Base):

    __tablename__ = "scans"

    id = Column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)

    device_id = Column(
        Uuid(as_uuid=True),
        ForeignKey("devices.id"),
        nullable=False,
        index=True
    )

    scan_status = Column(String(30), default="pending", nullable=False)

    model_version = Column(String(50), nullable=True)

    detection_results = Column(JSON, nullable=True)

    error_message = Column(Text, nullable=True)

    scanned_at = Column(DateTime(timezone=True), server_default=func.now())
