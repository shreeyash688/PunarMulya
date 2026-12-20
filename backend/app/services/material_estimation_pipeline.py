import math
from uuid import UUID

from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from app.models.device import Device
from app.models.scan import Scan
from app.models.material_estimate import MaterialEstimate

from app.services.material_calculation_service import (
    calculate_material_estimate,
)


def process_material_estimates(
    db: Session,
    scan_id: UUID,
    user_id: UUID,
    detected_materials: list[dict],
) -> list[MaterialEstimate] | None:

    # Verify scan ownership
    result = (
        db.query(Scan, Device)
        .join(Device, Scan.device_id == Device.id)
        .filter(
            Scan.id == scan_id,
            Device.user_id == user_id,
        )
        .first()
    )

    if not result:
        return None

    scan, device = result

    if scan.scan_status != "completed":
        raise ValueError("Scan must be completed before material estimation")

    if not isinstance(detected_materials, list) or not detected_materials:
        raise ValueError("detected_materials must be a non-empty list")

    calculated_estimates = []
    total_detected_weight = 0.0

    for item in detected_materials:

        if not isinstance(item, dict):
            raise ValueError("Each material entry must be a dictionary")

        material_name = item.get("material_name")
        detected_quantity = item.get("detected_quantity")
        recovery_efficiency = item.get("recovery_efficiency")

        if not isinstance(material_name, str) or not material_name.strip():
            raise ValueError("material_name is required")

        if (
            isinstance(detected_quantity, bool)
            or not isinstance(detected_quantity, (int, float))
            or not math.isfinite(detected_quantity)
            or detected_quantity < 0
        ):
            raise ValueError("detected_quantity must be a valid non-negative number")

        if (
            isinstance(recovery_efficiency, bool)
            or not isinstance(recovery_efficiency, (int, float))
            or not math.isfinite(recovery_efficiency)
            or not 0 <= recovery_efficiency <= 100
        ):
            raise ValueError("recovery_efficiency must be between 0 and 100")

        total_detected_weight += detected_quantity

        if device.estimated_weight is not None:
            if total_detected_weight > device.estimated_weight:
                raise ValueError(
                    "Total material weight exceeds device estimated weight"
                )

        calculated_data = calculate_material_estimate(
            material_name=material_name,
            detected_quantity=detected_quantity,
            recovery_efficiency=recovery_efficiency,
        )

        calculated_estimates.append(calculated_data)

    new_estimates = [
        MaterialEstimate(
            scan_id=scan_id,
            **estimate_data,
        )
        for estimate_data in calculated_estimates
    ]

    try:
        db.add_all(new_estimates)
        db.commit()

        for estimate in new_estimates:
            db.refresh(estimate)

    except SQLAlchemyError:
        db.rollback()
        raise

    return new_estimates