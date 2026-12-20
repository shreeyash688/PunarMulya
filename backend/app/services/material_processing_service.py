import math
from uuid import UUID

from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from app.models.device import Device
from app.models.scan import Scan
from app.models.material_estimate import MaterialEstimate

from app.services.material_quantity_estimation_service import (
    estimate_material_quantities,
)

from app.services.material_calculation_service import (
    calculate_material_estimate,
)


# Illustrative recovery efficiency assumptions.
# These values must eventually be validated using real recycling data.
RECOVERY_EFFICIENCY = {
    "copper": 85,
    "aluminium": 80,
    "plastic": 60,
    "lithium": 70,
}


def process_detected_components(
    db: Session,
    scan_id: UUID,
    user_id: UUID,
    detections: list[dict],
) -> dict | None:
    """
    Process YOLO detections and save approximate material estimates.

    Workflow:
    1. Verify scan ownership and status.
    2. Estimate material quantities.
    3. Calculate recoverable quantities and values.
    4. Save supported estimates in PostgreSQL.

    Device weight is not required.
    """

    # Verify that the scan belongs to the user.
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
        raise ValueError(
            "Scan must be completed before material processing"
        )

    if not isinstance(detections, list) or not detections:
        raise ValueError("detections must be a non-empty list")

    # Step 1: Estimate material quantities.
    quantity_result = estimate_material_quantities(detections)

    calculated_estimates = []
    unsupported_materials = []

    # Step 2: Calculate recovery quantity and value.
    for material in quantity_result["estimated_materials"]:

        material_name = material["material_name"]
        detected_quantity = material["detected_quantity"]

        # Some mapped materials do not have configured prices.
        if material_name not in RECOVERY_EFFICIENCY:
            unsupported_materials.append(material_name)
            continue

        calculated_data = calculate_material_estimate(
            material_name=material_name,
            detected_quantity=detected_quantity,
            recovery_efficiency=RECOVERY_EFFICIENCY[material_name],
        )

        calculated_estimates.append(
            MaterialEstimate(
                scan_id=scan_id,
                **calculated_data,
            )
        )

    # Step 3: Save all estimates together.
    try:
        db.add_all(calculated_estimates)
        db.commit()

        for estimate in calculated_estimates:
            db.refresh(estimate)

    except SQLAlchemyError:
        db.rollback()
        raise

    return {
        "scan_id": str(scan_id),
        "estimated_materials": quantity_result["estimated_materials"],
        "saved_estimates": calculated_estimates,
        "unsupported_materials": sorted(set(unsupported_materials)),
        "total_component_weight_grams": (
            quantity_result["total_component_weight_grams"]
        ),
        "estimate_method": quantity_result["estimate_method"],
        "is_approximate": True,
        "note": quantity_result["note"],
    }
