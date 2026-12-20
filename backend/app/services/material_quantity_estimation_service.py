
from app.services.component_mapping_service import map_detected_components


# Illustrative reference weights in grams.
# These are prototype assumptions, NOT actual measured weights.
COMPONENT_REFERENCE_WEIGHTS = {
    "circuit_board": 150,
    "battery": 250,
    "wire": 50,
    "casing": 300,
    "heat_sink": 100,
    "connector": 20,
}


def estimate_material_quantities(detections: list[dict]) -> dict:
    """
    Estimate material quantities from detected electronic components.

    Expected input:
    [
        {
            "component_name": "circuit_board",
            "confidence": 0.95
        },
        {
            "component_name": "battery",
            "confidence": 0.90
        }
    ]

    Returns approximate material quantities in grams and kilograms.

    Reference weights and material percentages are illustrative.
    They must be validated against real e-waste data before real-world use.
    """

    if not isinstance(detections, list) or not detections:
        raise ValueError("detections must be a non-empty list")

    # Map detected components to their material compositions.
    mapped_components = map_detected_components(detections)

    material_quantities = {}
    total_component_weight = 0.0

    for component in mapped_components:

        component_name = component["component_name"]

        if component_name not in COMPONENT_REFERENCE_WEIGHTS:
            raise ValueError(
                f"No reference weight available for: {component_name}"
            )

        # Get illustrative component weight.
        component_weight = COMPONENT_REFERENCE_WEIGHTS[component_name]

        total_component_weight += component_weight

        # Get material composition percentages.
        materials = component["materials"]

        for material_name, percentage in materials.items():

            material_weight = (
                component_weight * percentage / 100
            )

            if material_name not in material_quantities:
                material_quantities[material_name] = 0.0

            material_quantities[material_name] += material_weight

    # Convert quantities into grams and kilograms.
    estimated_materials = []

    for material_name, quantity_grams in material_quantities.items():

        estimated_materials.append({
            "material_name": material_name,
            "detected_quantity": round(quantity_grams / 1000, 4),
            "quantity_grams": round(quantity_grams, 2),
            "quantity_unit": "kg",
        })

    return {
        "estimated_materials": estimated_materials,
        "total_component_weight_grams": round(
            total_component_weight, 2
        ),
        "estimate_method": "reference_based",
        "is_approximate": True,
        "note": (
            "Quantities are approximate prototype estimates based "
            "on illustrative component weights and material percentages. "
            "They are not physically measured."
        ),
    }
