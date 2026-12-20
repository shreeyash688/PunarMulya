import uuid

import pytest

from app.models.material_estimate import MaterialEstimate
from app.services import (
    user_service,
    device_service,
    scan_service,
)

from app.services.material_estimation_pipeline import (
    process_material_estimates,
)


def create_completed_scan(db, weight=2.0):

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


def test_successful_material_estimation(db):

    user, device, scan = create_completed_scan(db)

    materials = [
        {
            "material_name": "copper",
            "detected_quantity": 0.5,
            "recovery_efficiency": 85,
        },
        {
            "material_name": "plastic",
            "detected_quantity": 0.3,
            "recovery_efficiency": 75,
        },
    ]

    results = process_material_estimates(
        db,
        scan.id,
        user.id,
        materials,
    )

    assert len(results) == 2

    copper = next(
        item for item in results
        if item.material_name == "copper"
    )

    assert copper.estimated_quantity == 0.425
    assert copper.estimated_value == 318.75

    assert db.query(MaterialEstimate).count() == 2


def test_other_user_cannot_access_scan(db):

    user, device, scan = create_completed_scan(db)

    other_user = user_service.create_user_profile(
        db,
        uuid.uuid4(),
        "Other User",
        f"{uuid.uuid4()}@test.com",
    )

    result = process_material_estimates(
        db,
        scan.id,
        other_user.id,
        [
            {
                "material_name": "copper",
                "detected_quantity": 0.5,
                "recovery_efficiency": 85,
            }
        ],
    )

    assert result is None
    assert db.query(MaterialEstimate).count() == 0


def test_material_weight_cannot_exceed_device_weight(db):

    user, device, scan = create_completed_scan(db, weight=1.0)

    with pytest.raises(ValueError, match="exceeds device"):
        process_material_estimates(
            db,
            scan.id,
            user.id,
            [
                {
                    "material_name": "copper",
                    "detected_quantity": 0.7,
                    "recovery_efficiency": 85,
                },
                {
                    "material_name": "aluminium",
                    "detected_quantity": 0.5,
                    "recovery_efficiency": 90,
                },
            ],
        )

    assert db.query(MaterialEstimate).count() == 0


def test_unsupported_material_is_rejected(db):

    user, device, scan = create_completed_scan(db)

    with pytest.raises(ValueError, match="Unsupported material"):
        process_material_estimates(
            db,
            scan.id,
            user.id,
            [
                {
                    "material_name": "gold",
                    "detected_quantity": 0.5,
                    "recovery_efficiency": 85,
                }
            ],
        )

    assert db.query(MaterialEstimate).count() == 0


def test_negative_quantity_is_rejected(db):

    user, device, scan = create_completed_scan(db)

    with pytest.raises(ValueError, match="detected_quantity"):
        process_material_estimates(
            db,
            scan.id,
            user.id,
            [
                {
                    "material_name": "copper",
                    "detected_quantity": -0.5,
                    "recovery_efficiency": 85,
                }
            ],
        )


@pytest.mark.parametrize(
    "efficiency",
    [-1, 101, None, "invalid"],
)
def test_invalid_recovery_efficiency_is_rejected(db, efficiency):

    user, device, scan = create_completed_scan(db)

    with pytest.raises(ValueError, match="recovery_efficiency"):
        process_material_estimates(
            db,
            scan.id,
            user.id,
            [
                {
                    "material_name": "copper",
                    "detected_quantity": 0.5,
                    "recovery_efficiency": efficiency,
                }
            ],
        )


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
            "device_name": "Phone",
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
        process_material_estimates(
            db,
            scan.id,
            user.id,
            [
                {
                    "material_name": "copper",
                    "detected_quantity": 0.5,
                    "recovery_efficiency": 85,
                }
            ],
        )


def test_empty_material_list_is_rejected(db):

    user, device, scan = create_completed_scan(db)

    with pytest.raises(ValueError, match="non-empty list"):
        process_material_estimates(
            db,
            scan.id,
            user.id,
            [],
        )


def test_missing_device_weight_allows_estimation(db):

    user, device, scan = create_completed_scan(db, weight=None)

    results = process_material_estimates(
        db,
        scan.id,
        user.id,
        [
            {
                "material_name": "copper",
                "detected_quantity": 0.5,
                "recovery_efficiency": 85,
            }
        ],
    )

    assert len(results) == 1
    assert results[0].estimated_quantity == 0.425