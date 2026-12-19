import uuid

from sqlalchemy import Column, String, Float, DateTime, ForeignKey, func
from sqlalchemy import Uuid

from app.database.connection import Base


class Device(Base):

    __tablename__ = "devices"

    id = Column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)

    user_id = Column(
        Uuid(as_uuid=True),
        ForeignKey("users.id"),
        nullable=False,
        index=True
    )

    device_name = Column(String(100), nullable=False)

    category = Column(String(50), nullable=False)

    brand = Column(String(100), nullable=True)

    model = Column(String(100), nullable=True)

    condition = Column(String(50), nullable=False)

    estimated_weight = Column(Float, nullable=True)

    status = Column(String(30), default="registered", nullable=False)

    created_at = Column(DateTime(timezone=True), server_default=func.now())