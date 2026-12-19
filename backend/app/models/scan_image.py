import uuid

from sqlalchemy import Column, String, DateTime, ForeignKey, func
from sqlalchemy import Uuid

from app.database.connection import Base


class ScanImage(Base):

    __tablename__ = "scan_images"

    id = Column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)

    scan_id = Column(
        Uuid(as_uuid=True),
        ForeignKey("scans.id"),
        nullable=False,
        index=True
    )

    image_url = Column(String(500), nullable=False)

    image_name = Column(String(255), nullable=True)

    created_at = Column(DateTime(timezone=True), server_default=func.now())