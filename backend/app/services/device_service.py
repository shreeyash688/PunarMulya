from uuid import UUID

from sqlalchemy.exc import IntegrityError, SQLAlchemyError
from sqlalchemy.orm import Session

from app.models.device import Device

ALLOWED_DEVICE_FIELDS = {
    "device_name",
    "category",
    "brand",
    "model",
    "condition",
    "estimated_weight",
}
REQUIRED_NON_EMPTY_FIELDS = {"device_name", "category", "condition"}


def create_device(db: Session, user_id: UUID, device_data: dict) -> Device:
    """
    Register a new device owned by the authenticated user.

    Explicitly whitelists fields to prevent mass assignment of `user_id` or `status`.
    """
    if "user_id" in device_data:
        raise ValueError("user_id cannot be supplied in device_data")

    filtered_data = {
        key: value
        for key, value in device_data.items()
        if key in ALLOWED_DEVICE_FIELDS
    }

    for field in REQUIRED_NON_EMPTY_FIELDS:
        val = filtered_data.get(field)
        if not isinstance(val, str) or not val.strip():
            raise ValueError(f"{field} is required and cannot be empty")
        filtered_data[field] = val.strip()

    estimated_weight = filtered_data.get("estimated_weight")
    if estimated_weight is not None and estimated_weight < 0:
        raise ValueError("estimated_weight cannot be negative")

    new_device = Device(
        user_id=user_id,
        status="registered",
        **filtered_data,
    )

    try:
        db.add(new_device)
        db.commit()
        db.refresh(new_device)
    except SQLAlchemyError:
        db.rollback()
        raise

    return new_device


def get_device_by_id(
    db: Session,
    device_id: UUID,
    user_id: UUID,
) -> Device | None:
    """Fetch a single device only if it belongs to `user_id`."""
    return (
        db.query(Device)
        .filter(Device.id == device_id, Device.user_id == user_id)
        .first()
    )


def get_user_devices(db: Session, user_id: UUID) -> list[Device]:
    """Return all devices owned by `user_id`."""
    return (
        db.query(Device)
        .filter(Device.user_id == user_id)
        .order_by(Device.created_at.desc())
        .all()
    )


def update_device(
    db: Session,
    device_id: UUID,
    user_id: UUID,
    device_data: dict,
) -> Device | None:
    """
    Update allowed fields of a device owned by `user_id`.

    Rejects attempts to modify `user_id`.
    """
    if "user_id" in device_data:
        raise ValueError("user_id cannot be modified")

    device = get_device_by_id(db, device_id, user_id)
    if not device:
        return None

    for key, value in device_data.items():
        if key not in ALLOWED_DEVICE_FIELDS:
            continue

        if key in REQUIRED_NON_EMPTY_FIELDS:
            if not isinstance(value, str) or not value.strip():
                raise ValueError(f"{key} cannot be empty")
            value = value.strip()

        if key == "estimated_weight" and value is not None and value < 0:
            raise ValueError("estimated_weight cannot be negative")

        setattr(device, key, value)

    try:
        db.commit()
        db.refresh(device)
    except SQLAlchemyError:
        db.rollback()
        raise

    return device


def delete_device(db: Session, device_id: UUID, user_id: UUID) -> bool:
    """Delete a device only if it belongs to `user_id`."""
    device = get_device_by_id(db, device_id, user_id)
    if not device:
        return False

    try:
        db.delete(device)
        db.commit()
    except IntegrityError as exc:
        db.rollback()
        raise ValueError(
            "Cannot delete device with existing scans or recycling records"
        ) from exc
    except SQLAlchemyError:
        db.rollback()
        raise

    return True
