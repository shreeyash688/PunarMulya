import hashlib
import hmac
import os
import secrets
import uuid

from datetime import datetime, timedelta, timezone
from pathlib import Path

from dotenv import load_dotenv
from sqlalchemy.orm import Session

from app.models.email_otp import EmailOTP


BASE_DIR = Path(__file__).resolve().parents[2]
load_dotenv(BASE_DIR / ".env")

OTP_SECRET = os.getenv("OTP_SECRET")

OTP_EXPIRY_MINUTES = 5
OTP_MAX_ATTEMPTS = 5
OTP_RESEND_COOLDOWN_SECONDS = 60


def generate_otp() -> str:
    """Generate a secure 6-digit OTP."""
    return f"{secrets.randbelow(900000) + 100000}"


def hash_otp(email: str, otp: str) -> str:
    """Create an HMAC-SHA256 hash of the OTP."""

    if not OTP_SECRET:
        raise RuntimeError("OTP_SECRET is not configured")

    message = f"{email}:{otp}".encode("utf-8")

    return hmac.new(
        OTP_SECRET.encode("utf-8"),
        message,
        hashlib.sha256,
    ).hexdigest()


def _make_aware(value: datetime) -> datetime:
    """Handle timezone-aware and SQLite naive datetimes."""
    if value.tzinfo is None:
        return value.replace(tzinfo=timezone.utc)

    return value


def create_otp(db: Session, email: str) -> str:
    """Generate and store an OTP for an email address."""

    email = email.strip().lower()
    now = datetime.now(timezone.utc)

    existing = (
        db.query(EmailOTP)
        .filter(EmailOTP.email == email)
        .first()
    )

    if existing:
        last_sent = _make_aware(existing.last_sent_at)

        elapsed = (now - last_sent).total_seconds()

        if elapsed < OTP_RESEND_COOLDOWN_SECONDS:
            raise ValueError("Please wait before requesting another OTP")

    otp = generate_otp()

    if existing:
        existing.otp_hash = hash_otp(email, otp)
        existing.expires_at = now + timedelta(minutes=OTP_EXPIRY_MINUTES)
        existing.attempts = 0
        existing.last_sent_at = now

    else:
        record = EmailOTP(
            id=uuid.uuid4(),
            email=email,
            otp_hash=hash_otp(email, otp),
            expires_at=now + timedelta(minutes=OTP_EXPIRY_MINUTES),
            attempts=0,
            last_sent_at=now,
        )

        db.add(record)

    db.commit()

    return otp

def verify_otp(
    db: Session,
    email: str,
    otp: str,
    delete_after_verification: bool = True,
) -> bool:
    """Verify an OTP and optionally delete it."""

    email = email.strip().lower()

    record = (
        db.query(EmailOTP)
        .filter(EmailOTP.email == email)
        .first()
    )

    if not record:
        raise ValueError("OTP not found. Please request a new OTP")

    now = datetime.now(timezone.utc)

    if _make_aware(record.expires_at) <= now:
        db.delete(record)
        db.commit()
        raise ValueError("OTP has expired. Please request a new OTP")

    if record.attempts >= OTP_MAX_ATTEMPTS:
        raise ValueError("Maximum OTP attempts exceeded. Request a new OTP")

    expected_hash = hash_otp(email, otp)

    if not hmac.compare_digest(record.otp_hash, expected_hash):
        record.attempts += 1
        db.commit()
        raise ValueError("Invalid OTP")

    if delete_after_verification:
        db.delete(record)
        db.commit()

    return True


def delete_otp(db: Session, email: str) -> None:
    """Delete OTP after successful account creation."""

    email = email.strip().lower()

    record = (
        db.query(EmailOTP)
        .filter(EmailOTP.email == email)
        .first()
    )

    if record:
        db.delete(record)
        db.commit()