
import uuid

import pytest

from app.models.material_estimate import MaterialEstimate

from app.services import (
    user_service,
    device_service,
    scan_service,
)

from app.services.material_processing_service import (
    process_detected_components,
)


def create_completed_scan(db, weight=None):

    user = user_service.create_user_profile(
        db,
        uuid.uuid4(),
        "Test User",
        f"{uuid.uuid4()}@test.com",
    )

    device = device_service.create_device(
        db,
        user.id,
        {
            "device_name": "Test Laptop",
            "category": "Laptop",
            "condition": "broken",
            "estimated_weight": weight,
        },
    )

    scan = scan_service.create_scan(
        db,
        device.id,
        user.id,
    )

    scan_service.update_scan_results(
        db,
        scan.id,
        {"test": "completed"},
        "test-model",
        user_id=user.id,
        is_system=True,
    )

    return user, device, scan


def test_successful_material_processing(db):

    user, device, scan = create_completed_scan(db)

    detections = [
        {
            "component_name": "circuit_board",
            "confidence": 0.95,
        },
        {
            "component_name": "battery",
            "confidence": 0.90,
        },
    ]

    result = process_detected_components(
        db,
        scan.id,
        user.id,
        detections,
    )

    assert result is not None
    assert result["is_approximate"] is True
    assert result["total_component_weight_grams"] == 400

    assert len(result["saved_estimates"]) == 4
    assert db.query(MaterialEstimate).count() == 4


def test_material_quantities_are_calculated(db):

    user, device, scan = create_completed_scan(db)

    detections = [
        {
            "component_name": "circuit_board",
            "confidence": 0.95,
        }
    ]

    result = process_detected_components(
        db,
        scan.id,
        user.id,
        detections,
    )

    materials = {
        item.material_name: item
        for item in result["saved_estimates"]
    }

    assert materials["copper"].estimated_quantity == 0.038
    assert materials["copper"].estimated_value == 28.69

    assert materials["plastic"].estimated_value == 0.45


def test_unsupported_materials_are_skipped(db):

    user, device, scan = create_completed_scan(db)

    detections = [
        {
            "component_name": "circuit_board",
            "confidence": 0.95,
        }
    ]

    result = process_detected_components(
        db,
        scan.id,
        user.id,
        detections,
    )

    assert "other_metals" in result["unsupported_materials"]

    saved_materials = [
        item.material_name
        for item in result["saved_estimates"]
    ]

    assert "other_metals" not in saved_materials


def test_device_weight_is_not_required(db):

    user, device, scan = create_completed_scan(db, weight=None)

    result = process_detected_components(
        db,
        scan.id,
        user.id,
        [
            {
                "component_name": "battery",
                "confidence": 0.90,
            }
        ],
    )

    assert result is not None
    assert len(result["saved_estimates"]) == 2


def test_other_user_cannot_process_scan(db):

    user, device, scan = create_completed_scan(db)

    other_user = user_service.create_user_profile(
        db,
        uuid.uuid4(),
        "Other User",
        f"{uuid.uuid4()}@test.com",
    )

    result = process_detected_components(
        db,
        scan.id,
        other_user.id,
        [
            {
                "component_name": "battery",
                "confidence": 0.90,
            }
        ],
    )

    assert result is None
    assert db.query(MaterialEstimate).count() == 0


def test_pending_scan_cannot_be_processed(db):

    user = user_service.create_user_profile(
        db,
        uuid.uuid4(),
        "Pending User",
        f"{uuid.uuid4()}@test.com",
    )

    device = device_service.create_device(
        db,
        user.id,
        {
            "device_name": "Test Phone",
            "category": "Mobile",
            "condition": "broken",
        },
    )

    scan = scan_service.create_scan(
        db,
        device.id,
        user.id,
    )

    with pytest.raises(ValueError, match="must be completed"):

        process_detected_components(
            db,
            scan.id,
            user.id,
            [
                {
                    "component_name": "battery",
                    "confidence": 0.90,
                }
            ],
        )


def test_empty_detections_are_rejected(db):

    user, device, scan = create_completed_scan(db)

    with pytest.raises(ValueError, match="non-empty list"):

        process_detected_components(
            db,
            scan.id,
            user.id,
            [],
        )


def test_unsupported_component_is_rejected(db):

    user, device, scan = create_completed_scan(db)

    with pytest.raises(ValueError, match="Unsupported component"):

        process_detected_components(
            db,
            scan.id,
            user.id,
            [
                {
                    "component_name": "unknown_component",
                    "confidence": 0.95,
                }
            ],
        )

    assert db.query(MaterialEstimate).count() == 0


@pytest.mark.parametrize(
    "confidence",
    [-0.1, 1.1, "invalid", True],
)
def test_invalid_confidence_is_rejected(db, confidence):

    user, device, scan = create_completed_scan(db)

    with pytest.raises(ValueError, match="confidence"):

        process_detected_components(
            db,
            scan.id,
            user.id,
            [
                {
                    "component_name": "battery",
                    "confidence": confidence,
                }
            ],
        )

    assert db.query(MaterialEstimate).count() == 0
