MATERIAL_PRICES = {
    "copper": 750,
    "aluminium": 180,
    "iron": 35,
    "plastic": 20,
    "lithium": 1200,
}


def calculate_material_estimate(
    material_name: str,
    detected_quantity: float,
    recovery_efficiency: float,
    quantity_unit: str = "kg",
) -> dict:

    material = material_name.strip().lower()

    if material not in MATERIAL_PRICES:
        raise ValueError(f"Unsupported material: {material_name}")

    if detected_quantity < 0:
        raise ValueError("Quantity cannot be negative")

    if not 0 <= recovery_efficiency <= 100:
        raise ValueError("Recovery efficiency must be between 0 and 100")

    if quantity_unit.lower() != "kg":
        raise ValueError("Currently only kg is supported")

    recoverable_quantity = (
        detected_quantity * recovery_efficiency / 100
    )

    price_per_kg = MATERIAL_PRICES[material]

    estimated_value = recoverable_quantity * price_per_kg

    return {
        "material_name": material,
        "estimated_quantity": round(recoverable_quantity, 3),
        "quantity_unit": "kg",
        "recovery_efficiency": recovery_efficiency,
        "estimated_value": round(estimated_value, 2),
        "currency": "INR",
    }