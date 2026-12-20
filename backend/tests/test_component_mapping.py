import pytest

from app.services.component_mapping_service import (
    map_detected_components,
)


def test_circuit_board_mapping():

    results = map_detected_components([
        {
            "component_name": "circuit_board",
            "confidence": 0.95,
        }
    ])

    assert len(results) == 1

    assert results[0]["component_name"] == "circuit_board"

    assert "copper" in results[0]["materials"]
    assert "plastic" in results[0]["materials"]


def test_component_alias_mapping():

    results = map_detected_components([
        {
            "component_name": "motherboard",
            "confidence": 0.90,
        }
    ])

    assert results[0]["component_name"] == "circuit_board"


def test_multiple_component_mapping():

    results = map_detected_components([
        {"component_name": "battery", "confidence": 0.95},
        {"component_name": "wire", "confidence": 0.88},
        {"component_name": "heat_sink", "confidence": 0.92},
    ])

    assert len(results) == 3


def test_missing_component_name():

    with pytest.raises(ValueError, match="component_name"):
        map_detected_components([
            {"confidence": 0.90}
        ])


def test_unsupported_component():

    with pytest.raises(ValueError, match="Unsupported component"):
        map_detected_components([
            {"component_name": "keyboard"}
        ])


def test_empty_detection_list():

    with pytest.raises(ValueError, match="non-empty list"):
        map_detected_components([])


@pytest.mark.parametrize(
    "confidence",
    [-0.1, 1.1, "invalid", True],
)
def test_invalid_confidence(confidence):

    with pytest.raises(ValueError, match="confidence"):
        map_detected_components([
            {
                "component_name": "battery",
                "confidence": confidence,
            }
        ])


def test_material_percentages_total_100():

    results = map_detected_components([
        {"component_name": "circuit_board"}
    ])

    total = sum(results[0]["materials"].values())

    assert total == 100