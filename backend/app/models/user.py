from sqlalchemy import Column, String, Boolean, DateTime, func
from sqlalchemy import Uuid

from app.database.connection import Base


class User(Base):

    __tablename__ = "users"

    id = Column(Uuid(as_uuid=True), primary_key=True)

    full_name = Column(String(100), nullable=False)

    email = Column(String(255), unique=True, nullable=False, index=True)

    role = Column(String(30), nullable=False, default="user")

    is_active = Column(Boolean, default=True, nullable=False)

    created_at = Column(DateTime(timezone=True), server_default=func.now())

    updated_at = Column(
        DateTime(timezone=True),
        server_default=func.now(),
        onupdate=func.now()
    )