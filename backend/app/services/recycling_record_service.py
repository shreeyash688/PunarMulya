from urllib.parse import urlparse
from uuid import UUID

from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from app.models.device import Device
from app.models.recycler import Recycler
from app.models.recycling_record import RecyclingRecord
from app.models.user import User

ALLOWED_RECYCLING_STATUSES = {"pending", "collected", "processing", "recycled"}
ALLOWED_STATUS_TRANSITIONS = {
    "pending": {"collected", "processing", "recycled"},
    "collected": {"processing", "recycled"},
    "processing": {"recycled"},
    "recycled": set(),
}


def _validate_certificate_url(certificate_url: str) -> str:
    """Ensure certificate URLs are valid HTTPS URLs and within column limits."""
    if not isinstance(certificate_url, str) or not certificate_url.strip():
        raise ValueError("certificate_url cannot be empty")

    cleaned = certificate_url.strip()
    if len(cleaned) > 500:
        raise ValueError("certificate_url exceeds maximum length of 500 characters")

    parsed = urlparse(cleaned)
    if parsed.scheme != "https" or not parsed.netloc:
        raise ValueError("certificate_url must be a valid HTTPS URL")

    return cleaned


def create_recycling_record(
    db: Session,
    user_id: UUID,
    record_data: dict,
) -> RecyclingRecord | None:
    """
    Create a pending handover record for a device owned by `user_id`
    to an existing, verified recycler.
    """
    device = (
        db.query(Device)
        .filter(
            Device.id == record_data["device_id"],
            Device.user_id == user_id,
        )
        .first()
    )
    if not device:
        return None

    recycler = (
        db.query(Recycler)
        .filter(
            Recycler.id == record_data["recycler_id"],
            Recycler.is_verified.is_(True),
        )
        .first()
    )
    if not recycler:
        raise ValueError("Selected recycler does not exist or is not verified")

    new_record = RecyclingRecord(
        device_id=device.id,
        recycler_id=recycler.id,
        recycling_status="pending",
        handover_date=record_data.get("handover_date"),
        certificate_url=None,
        notes=record_data.get("notes"),
    )

    try:
        db.add(new_record)
        db.commit()
        db.refresh(new_record)
    except SQLAlchemyError:
        db.rollback()
        raise

    return new_record


def get_recycling_record_by_id(
    db: Session,
    record_id: UUID,
    user_id: UUID,
) -> RecyclingRecord | None:
    """Fetch a recycling record only if its device belongs to `user_id`."""
    return (
        db.query(RecyclingRecord)
        .join(Device)
        .filter(RecyclingRecord.id == record_id, Device.user_id == user_id)
        .first()
    )


def get_device_recycling_records(
    db: Session,
    device_id: UUID,
    user_id: UUID,
) -> list[RecyclingRecord]:
    """Return recycling records for a device owned by `user_id`."""
    return (
        db.query(RecyclingRecord)
        .join(Device)
        .filter(
            RecyclingRecord.device_id == device_id,
            Device.user_id == user_id,
        )
        .order_by(RecyclingRecord.created_at.desc())
        .all()
    )


def update_recycling_status(
    db: Session,
    record_id: UUID,
    recycling_status: str,
    actor_user_id: UUID,
    certificate_url: str | None = None,
) -> RecyclingRecord | None:
    """
    Update recycling status and optional certificate URL.

    Only active administrators or verified recyclers associated with the record
    may update the status. Ordinary users cannot confirm recycling.
    """
    if recycling_status not in ALLOWED_RECYCLING_STATUSES:
        raise ValueError("Invalid recycling status")

    actor = (
        db.query(User)
        .filter(User.id == actor_user_id, User.is_active.is_(True))
        .first()
    )
    if not actor or actor.role not in ("admin", "recycler"):
        raise PermissionError(
            "Only authorised administrators or verified recyclers can update recycling status"
        )

    record = (
        db.query(RecyclingRecord)
        .filter(RecyclingRecord.id == record_id)
        .first()
    )
    if not record:
        return None

    recycler = (
        db.query(Recycler)
        .filter(Recycler.id == record.recycler_id)
        .first()
    )
    if not recycler or not recycler.is_verified:
        raise PermissionError("Associated recycler is not verified")

    if actor.role == "recycler":
        if not recycler.email or recycler.email.lower() != actor.email.lower():
            raise PermissionError(
                "Recycler is not authorised to update this recycling record"
            )

    if recycling_status != record.recycling_status:
        allowed_next = ALLOWED_STATUS_TRANSITIONS.get(record.recycling_status, set())
        if recycling_status not in allowed_next:
            raise ValueError(
                f"Invalid status transition from '{record.recycling_status}' to '{recycling_status}'"
            )

    if certificate_url is not None:
        if recycling_status != "recycled":
            raise ValueError(
                "certificate_url can only be set when recycling_status is 'recycled'"
            )
        record.certificate_url = _validate_certificate_url(certificate_url)

    record.recycling_status = recycling_status

    try:
        db.commit()
        db.refresh(record)
    except SQLAlchemyError:
        db.rollback()
        raise

    return record
