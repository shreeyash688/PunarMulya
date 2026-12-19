from pathlib import PurePosixPath
from urllib.parse import urlparse
from uuid import UUID

from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from app.models.device import Device
from app.models.scan import Scan
from app.models.scan_image import ScanImage

ALLOWED_IMAGE_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp"}


def _validate_image_url(image_url: str) -> str:
    """Ensure `image_url` is a valid HTTP(S) storage URL, not inline/data URI."""
    if not isinstance(image_url, str) or not image_url.strip():
        raise ValueError("image_url is required")

    cleaned = image_url.strip()
    if len(cleaned) > 500:
        raise ValueError("image_url exceeds maximum length of 500 characters")

    parsed = urlparse(cleaned)
    if parsed.scheme not in ("https", "http") or not parsed.netloc:
        raise ValueError(
            "image_url must be a valid HTTP(S) URL pointing to external storage"
        )

    return cleaned


def _validate_image_name(image_name: str | None) -> str | None:
    """Validate optional image filename metadata."""
    if image_name is None:
        return None

    if not isinstance(image_name, str):
        raise ValueError("image_name must be a string")

    cleaned = image_name.strip()
    if not cleaned:
        return None

    if len(cleaned) > 255:
        raise ValueError("image_name exceeds maximum length of 255 characters")

    if "/" in cleaned or "\\" in cleaned or ".." in cleaned:
        raise ValueError("image_name must not contain path traversal characters")

    ext = PurePosixPath(cleaned).suffix.lower()
    if ext and ext not in ALLOWED_IMAGE_EXTENSIONS:
        raise ValueError(f"Unsupported image file extension: {ext}")

    return cleaned


def create_scan_image(
    db: Session,
    scan_id: UUID,
    user_id: UUID,
    image_url: str,
    image_name: str | None = None,
) -> ScanImage | None:
    """
    Attach a Supabase Storage image URL to a scan owned by `user_id`.

    Actual image binaries must be stored in Supabase Storage, not PostgreSQL.
    """
    scan = (
        db.query(Scan)
        .join(Device)
        .filter(Scan.id == scan_id, Device.user_id == user_id)
        .first()
    )
    if not scan:
        return None

    validated_url = _validate_image_url(image_url)
    validated_name = _validate_image_name(image_name)

    new_image = ScanImage(
        scan_id=scan_id,
        image_url=validated_url,
        image_name=validated_name,
    )

    try:
        db.add(new_image)
        db.commit()
        db.refresh(new_image)
    except SQLAlchemyError:
        db.rollback()
        raise

    return new_image


def get_scan_images(
    db: Session,
    scan_id: UUID,
    user_id: UUID,
) -> list[ScanImage]:
    """List images for a scan only if the scan belongs to `user_id`."""
    return (
        db.query(ScanImage)
        .join(Scan)
        .join(Device)
        .filter(ScanImage.scan_id == scan_id, Device.user_id == user_id)
        .order_by(ScanImage.created_at.asc())
        .all()
    )


def get_scan_image_by_id(
    db: Session,
    image_id: UUID,
    user_id: UUID,
) -> ScanImage | None:
    """Fetch a single scan image only if its scan belongs to `user_id`."""
    return (
        db.query(ScanImage)
        .join(Scan)
        .join(Device)
        .filter(ScanImage.id == image_id, Device.user_id == user_id)
        .first()
    )


def delete_scan_image(db: Session, image_id: UUID, user_id: UUID) -> bool:
    """Delete a scan image record only if its scan belongs to `user_id`."""
    image = get_scan_image_by_id(db, image_id, user_id)
    if not image:
        return False

    try:
        db.delete(image)
        db.commit()
    except SQLAlchemyError:
        db.rollback()
        raise

    return True
