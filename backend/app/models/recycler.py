import uuid

from sqlalchemy import Column, String, Boolean, Float, DateTime, ForeignKey, func
from sqlalchemy import Uuid

from app.database.connection import Base


class Recycler(Base):

    __tablename__ = "recyclers"

    id = Column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    owner_id = Column(
    Uuid(as_uuid=True),
    ForeignKey("users.id", ondelete="SET NULL"),
    nullable=True
    )

    name = Column(String(150), nullable=False)

    address = Column(String(500), nullable=False)

    city = Column(String(100), nullable=False)

    state = Column(String(100), nullable=False)

    pincode = Column(String(10), nullable=True)

    contact_number = Column(String(20), nullable=True)

    email = Column(String(255), nullable=True)

    latitude = Column(Float, nullable=True)

    longitude = Column(Float, nullable=True)

    is_verified = Column(Boolean, default=False, nullable=False)

    created_at = Column(DateTime(timezone=True), server_default=func.now())