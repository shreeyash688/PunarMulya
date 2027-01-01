from sqlalchemy import Column, String, Integer, DateTime, func
from sqlalchemy import Uuid

from app.database.connection import Base


class EmailOTP(Base):

    __tablename__ = "email_otps"

    id = Column(Uuid(as_uuid=True), primary_key=True)

    email = Column(String(255), unique=True, nullable=False, index=True)

    otp_hash = Column(String(255), nullable=False)

    expires_at = Column(DateTime(timezone=True), nullable=False)

    attempts = Column(Integer, default=0, nullable=False)

    last_sent_at = Column(DateTime(timezone=True), nullable=False)

    created_at = Column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False
    )