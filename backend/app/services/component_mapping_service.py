# Approximate material composition of electronic components.
# Percentages are illustrative reference values, not measured values.

COMPONENT_MATERIALS = {
    "circuit_board": {
        "copper": 30,
        "plastic": 25,
        "other_metals": 45,
    },
    "battery": {
        "lithium": 10,
        "aluminium": 20,
        "other_materials": 70,
    },
    "wire": {
        "copper": 60,
        "plastic": 40,
    },
    "casing": {
        "plastic": 80,
        "aluminium": 20,
    },
    "heat_sink": {
        "aluminium": 90,
        "copper": 10,
    },
    "connector": {
        "copper": 50,
        "plastic": 50,
    },
}


COMPONENT_ALIASES = {
    "pcb": "circuit_board",
    "motherboard": "circuit_board",
    "circuit board": "circuit_board",
    "battery pack": "battery",
    "laptop battery": "battery",
    "wires": "wire",
    "cable": "wire",
    "cables": "wire",
    "outer casing": "casing",
    "plastic casing": "casing",
    "heatsink": "heat_sink",
    "heat sink": "heat_sink",
    "port": "connector",
    "usb port": "connector",
}


def map_detected_components(detections: list[dict]) -> list[dict]:
    """
    Map YOLO-detected components to approximate material compositions.

    Expected input:
    [
        {
            "component_name": "circuit_board",
            "confidence": 0.95
        }
    ]

    This function does not estimate component weight.
    """

    if not isinstance(detections, list) or not detections:
        raise ValueError("detections must be a non-empty list")

    mapped_components = []

    for detection in detections:

        if not isinstance(detection, dict):
            raise ValueError("Each detection must be a dictionary")

        component_name = detection.get("component_name")

        if not isinstance(component_name, str) or not component_name.strip():
            raise ValueError("component_name is required")

        normalized_name = component_name.strip().lower()

        normalized_name = COMPONENT_ALIASES.get(
            normalized_name,
            normalized_name,
        )

        if normalized_name not in COMPONENT_MATERIALS:
            raise ValueError(
                f"Unsupported component: {component_name}"
            )

        confidence = detection.get("confidence")

        if confidence is not None:
            if (
                isinstance(confidence, bool)
                or not isinstance(confidence, (int, float))
                or not 0 <= confidence <= 1
            ):
                raise ValueError(
                    "confidence must be between 0 and 1"
                )

        mapped_components.append({
            "component_name": normalized_name,
            "confidence": confidence,
            "materials": COMPONENT_MATERIALS[normalized_name].copy(),
        })

    return mapped_components