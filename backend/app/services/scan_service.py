from typing import Any
from uuid import UUID

from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from app.models.device import Device
from app.models.scan import Scan


def create_scan(db: Session, device_id: UUID, user_id: UUID) -> Scan | None:
    """Create a pending scan only for a device owned by `user_id`."""
    device = (
        db.query(Device)
        .filter(Device.id == device_id, Device.user_id == user_id)
        .first()
    )
    if not device:
        return None

    new_scan = Scan(
        device_id=device_id,
        scan_status="pending",
    )

    try:
        db.add(new_scan)
        db.commit()
        db.refresh(new_scan)
    except SQLAlchemyError:
        db.rollback()
        raise

    return new_scan


def get_scan_by_id(db: Session, scan_id: UUID, user_id: UUID) -> Scan | None:
    """Fetch a scan only if its parent device belongs to `user_id`."""
    return (
        db.query(Scan)
        .join(Device)
        .filter(Scan.id == scan_id, Device.user_id == user_id)
        .first()
    )


def get_device_scans(
    db: Session,
    device_id: UUID,
    user_id: UUID,
) -> list[Scan]:
    """Return scan history for a specific device owned by `user_id`."""
    return (
        db.query(Scan)
        .join(Device)
        .filter(Scan.device_id == device_id, Device.user_id == user_id)
        .order_by(Scan.scanned_at.desc())
        .all()
    )


def get_user_scans(db: Session, user_id: UUID) -> list[Scan]:
    """Return all scans across devices owned by `user_id`."""
    return (
        db.query(Scan)
        .join(Device)
        .filter(Device.user_id == user_id)
        .order_by(Scan.scanned_at.desc())
        .all()
    )


def update_scan_results(
    db: Session,
    scan_id: UUID,
    detection_results: dict[str, Any] | list[Any],
    model_version: str,
    user_id: UUID | None = None,
    is_system: bool = False,
) -> Scan | None:
    """
    Persist AI-generated detection results for a pending scan.

    Restricted to trusted internal AI pipeline callers (`is_system=True`);
    arbitrary users must never be permitted to modify AI-generated results.
    """
    if not is_system:
        raise PermissionError("Only the AI pipeline can update scan results")

    if detection_results is None:
        raise ValueError("detection_results cannot be None")

    cleaned_version = model_version.strip() if isinstance(model_version, str) else ""
    if not cleaned_version:
        raise ValueError("model_version is required")

    query = db.query(Scan).join(Device).filter(Scan.id == scan_id)
    if user_id is not None:
        query = query.filter(Device.user_id == user_id)

    scan = query.first()
    if not scan:
        return None

    if scan.scan_status not in ("pending", "processing"):
        raise ValueError(
            f"Cannot update results for scan with status '{scan.scan_status}'"
        )

    scan.detection_results = detection_results
    scan.model_version = cleaned_version
    scan.scan_status = "completed"
    scan.error_message = None

    try:
        db.commit()
        db.refresh(scan)
    except SQLAlchemyError:
        db.rollback()
        raise

    return scan


def mark_scan_failed(
    db: Session,
    scan_id: UUID,
    error_message: str,
    user_id: UUID | None = None,
    is_system: bool = False,
) -> Scan | None:
    """
    Mark a pending/processing scan as failed with a diagnostic message.

    Restricted to trusted internal AI pipeline callers (`is_system=True`).
    """
    if not is_system:
        raise PermissionError("Only the AI pipeline can mark a scan as failed")

    cleaned_error = error_message.strip() if isinstance(error_message, str) else ""
    if not cleaned_error:
        raise ValueError("error_message is required")

    query = db.query(Scan).join(Device).filter(Scan.id == scan_id)
    if user_id is not None:
        query = query.filter(Device.user_id == user_id)

    scan = query.first()
    if not scan:
        return None

    if scan.scan_status == "completed":
        raise ValueError("Cannot mark a completed scan as failed")

    scan.scan_status = "failed"
    scan.error_message = cleaned_error
    scan.detection_results = None

    try:
        db.commit()
        db.refresh(scan)
    except SQLAlchemyError:
        db.rollback()
        raise

    return scan
def mark_scan_processing(
    db: Session,
    scan_id: UUID,
    user_id: UUID,
) -> Scan | None:

    scan = get_scan_by_id(
        db=db,
        scan_id=scan_id,
        user_id=user_id,
    )

    if not scan:
        return None

    if scan.scan_status not in ("pending",):
        raise ValueError(
            f"Cannot start processing for scan with status '{scan.scan_status}'"
        )

    scan.scan_status = "processing"
    scan.error_message = None

    try:
        db.commit()
        db.refresh(scan)
    except SQLAlchemyError:
        db.rollback()
        raise

    return scan