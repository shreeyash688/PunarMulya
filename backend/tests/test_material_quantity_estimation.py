
import pytest

from app.services.material_quantity_estimation_service import (
    estimate_material_quantities,
)


def test_estimate_single_component():
    detections = [
        {
            "component_name": "circuit_board",
            "confidence": 0.95,
        }
    ]

    result = estimate_material_quantities(detections)

    assert result["total_component_weight_grams"] == 150
    assert result["is_approximate"] is True

    materials = {
        item["material_name"]: item["quantity_grams"]
        for item in result["estimated_materials"]
    }

    assert materials["copper"] == 45
    assert materials["plastic"] == 37.5
    assert materials["other_metals"] == 67.5


def test_estimate_multiple_components():
    detections = [
        {"component_name": "circuit_board", "confidence": 0.95},
        {"component_name": "battery", "confidence": 0.90},
    ]

    result = estimate_material_quantities(detections)

    assert result["total_component_weight_grams"] == 400

    materials = {
        item["material_name"]: item["quantity_grams"]
        for item in result["estimated_materials"]
    }

    assert materials["copper"] == 45
    assert materials["lithium"] == 25
    assert materials["aluminium"] == 50


def test_duplicate_components_are_combined():
    detections = [
        {"component_name": "wire", "confidence": 0.90},
        {"component_name": "wire", "confidence": 0.85},
    ]

    result = estimate_material_quantities(detections)

    materials = {
        item["material_name"]: item["quantity_grams"]
        for item in result["estimated_materials"]
    }

    assert result["total_component_weight_grams"] == 100
    assert materials["copper"] == 60
    assert materials["plastic"] == 40


def test_material_quantities_are_in_kg():
    detections = [
        {"component_name": "battery", "confidence": 0.90},
    ]

    result = estimate_material_quantities(detections)

    for material in result["estimated_materials"]:
        assert material["quantity_unit"] == "kg"
        assert material["detected_quantity"] >= 0


def test_alias_component_name():
    detections = [
        {"component_name": "pcb", "confidence": 0.95},
    ]

    result = estimate_material_quantities(detections)

    assert result["total_component_weight_grams"] == 150


@pytest.mark.parametrize("detections", [[], None, "battery", {}])
def test_invalid_detections(detections):
    with pytest.raises(ValueError):
        estimate_material_quantities(detections)


def test_unsupported_component():
    detections = [
        {"component_name": "screen", "confidence": 0.95},
    ]

    with pytest.raises(ValueError):
        estimate_material_quantities(detections)


def test_invalid_confidence():
    detections = [
        {"component_name": "battery", "confidence": 1.5},
    ]

    with pytest.raises(ValueError):
        estimate_material_quantities(detections)
