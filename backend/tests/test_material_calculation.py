import pytest

from app.services.material_calculation_service import (
    calculate_material_estimate,
)


@pytest.mark.parametrize(
    "material, quantity, efficiency, expected_quantity, expected_value",
    [
        ("copper", 0.5, 85, 0.425, 318.75),
        ("aluminium", 1.0, 90, 0.9, 162.0),
        ("iron", 2.0, 80, 1.6, 56.0),
        ("plastic", 1.0, 75, 0.75, 15.0),
        ("lithium", 0.2, 90, 0.18, 216.0),
    ],
)
def test_material_estimate(
    material,
    quantity,
    efficiency,
    expected_quantity,
    expected_value,
):
    result = calculate_material_estimate(
        material_name=material,
        detected_quantity=quantity,
        recovery_efficiency=efficiency,
    )

    assert result["material_name"] == material
    assert result["estimated_quantity"] == expected_quantity
    assert result["estimated_value"] == expected_value
    assert result["quantity_unit"] == "kg"
    assert result["currency"] == "INR"


def test_unsupported_material():
    with pytest.raises(ValueError, match="Unsupported material"):
        calculate_material_estimate("gold", 0.5, 85)


def test_negative_quantity():
    with pytest.raises(ValueError, match="cannot be negative"):
        calculate_material_estimate("copper", -0.5, 85)


@pytest.mark.parametrize("efficiency", [-1, 101])
def test_invalid_recovery_efficiency(efficiency):
    with pytest.raises(ValueError, match="Recovery efficiency"):
        calculate_material_estimate("copper", 0.5, efficiency)


def test_unsupported_quantity_unit():
    with pytest.raises(ValueError, match="only kg is supported"):
        calculate_material_estimate(
            "copper",
            0.5,
            85,
            quantity_unit="g",
        )


def test_zero_quantity():
    result = calculate_material_estimate("copper", 0, 85)

    assert result["estimated_quantity"] == 0
    assert result["estimated_value"] == 0


def test_zero_recovery_efficiency():
    result = calculate_material_estimate("copper", 0.5, 0)

    assert result["estimated_quantity"] == 0
    assert result["estimated_value"] == 0