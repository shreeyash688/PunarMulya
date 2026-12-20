from uuid import UUID

from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from app.models.device import Device
from app.models.material_estimate import MaterialEstimate
from app.models.scan import Scan
from app.services.material_calculation_service import calculate_material_estimate

ALLOWED_QUANTITY_UNITS = {"kg", "g", "mg", "ton", "tons", "lb"}


def create_material_estimate(
    db: Session,
    scan_id: UUID,
    estimate_data: dict,
    user_id: UUID | None = None,
    is_system: bool = False,
) -> MaterialEstimate | None:
    """
    Create an AI-generated material recovery estimate for a scan.

    Restricted to trusted internal AI/estimation callers (`is_system=True`) so
    frontend users cannot submit arbitrary material quantities or estimated values.
    Note: `estimated_value` is a modeled estimate, not an actual selling price.
    """
    if not is_system:
        raise PermissionError(
            "Only the AI estimation pipeline can create material estimates"
        )

    query = db.query(Scan).join(Device).filter(Scan.id == scan_id)
    if user_id is not None:
        query = query.filter(Device.user_id == user_id)

    scan = query.first()
    if not scan:
        return None

    material_name = estimate_data.get("material_name")
    if not isinstance(material_name, str) or not material_name.strip():
        raise ValueError("material_name is required")
    material_name = material_name.strip()
    if len(material_name) > 100:
        raise ValueError("material_name exceeds maximum length of 100 characters")

    estimated_quantity = estimate_data.get("estimated_quantity")
    if estimated_quantity is not None and estimated_quantity < 0:
        raise ValueError("estimated_quantity cannot be negative")

    quantity_unit = estimate_data.get("quantity_unit", "kg")
    if not isinstance(quantity_unit, str) or quantity_unit.strip().lower() not in ALLOWED_QUANTITY_UNITS:
        raise ValueError(
            f"quantity_unit must be one of {sorted(ALLOWED_QUANTITY_UNITS)}"
        )
    quantity_unit = quantity_unit.strip().lower()

    recovery_efficiency = estimate_data.get("recovery_efficiency")
    if recovery_efficiency is not None and not (0.0 <= recovery_efficiency <= 100.0):
        raise ValueError("recovery_efficiency must be between 0 and 100")

    estimated_value = estimate_data.get("estimated_value")
    if estimated_value is not None and estimated_value < 0:
        raise ValueError("estimated_value cannot be negative")

    currency = estimate_data.get("currency", "INR")
    if (
        not isinstance(currency, str)
        or len(currency.strip()) != 3
        or not currency.strip().isalpha()
    ):
        raise ValueError("currency must be a 3-letter ISO currency code")
    currency = currency.strip().upper()

    new_estimate = MaterialEstimate(
        scan_id=scan_id,
        material_name=material_name,
        estimated_quantity=estimated_quantity,
        quantity_unit=quantity_unit,
        recovery_efficiency=recovery_efficiency,
        estimated_value=estimated_value,
        currency=currency,
    )

    try:
        db.add(new_estimate)
        db.commit()
        db.refresh(new_estimate)
    except SQLAlchemyError:
        db.rollback()
        raise

    return new_estimate
def create_calculated_material_estimate(
    db: Session,
    scan_id: UUID,
    material_name: str,
    detected_quantity: float,
    recovery_efficiency: float,
    user_id: UUID | None = None,
) -> MaterialEstimate | None:

    calculated_data = calculate_material_estimate(
        material_name=material_name,
        detected_quantity=detected_quantity,
        recovery_efficiency=recovery_efficiency,
    )

    return create_material_estimate(
        db=db,
        scan_id=scan_id,
        estimate_data=calculated_data,
        user_id=user_id,
        is_system=True,
    )

def get_scan_estimates(
    db: Session,
    scan_id: UUID,
    user_id: UUID,
) -> list[MaterialEstimate]:
    """Return material estimates for a scan only if its device belongs to `user_id`."""
    return (
        db.query(MaterialEstimate)
        .join(Scan)
        .join(Device)
        .filter(MaterialEstimate.scan_id == scan_id, Device.user_id == user_id)
        .all()
    )


def get_material_estimate_by_id(
    db: Session,
    estimate_id: UUID,
    user_id: UUID,
) -> MaterialEstimate | None:
    """Fetch a material estimate only if its scan belongs to `user_id`."""
    return (
        db.query(MaterialEstimate)
        .join(Scan)
        .join(Device)
        .filter(MaterialEstimate.id == estimate_id, Device.user_id == user_id)
        .first()
    )


def delete_material_estimate(
    db: Session,
    estimate_id: UUID,
    user_id: UUID | None = None,
    is_system: bool = False,
) -> bool:
    """
    Delete a material estimate.

    Restricted to trusted internal pipeline callers (`is_system=True`).
    """
    if not is_system:
        raise PermissionError(
            "Only the AI estimation pipeline can delete material estimates"
        )

    query = db.query(MaterialEstimate).join(Scan).join(Device).filter(
        MaterialEstimate.id == estimate_id
    )
    if user_id is not None:
        query = query.filter(Device.user_id == user_id)

    estimate = query.first()
    if not estimate:
        return False

    try:
        db.delete(estimate)
        db.commit()
    except SQLAlchemyError:
        db.rollback()
        raise

    return True
