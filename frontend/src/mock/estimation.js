// Copies of the backend's illustrative reference data and formulas, so sample-mode
// numbers match what the real pipeline would compute for the same detections.
// Sources: component_mapping_service.py, material_quantity_estimation_service.py,
// material_processing_service.py, material_calculation_service.py.

const COMPONENT_MATERIALS = {
  circuit_board: { copper: 30, plastic: 25, other_metals: 45 },
  battery: { lithium: 10, aluminium: 20, other_materials: 70 },
  wire: { copper: 60, plastic: 40 },
  casing: { plastic: 80, aluminium: 20 },
  heat_sink: { aluminium: 90, copper: 10 },
  connector: { copper: 50, plastic: 50 },
};

const REFERENCE_WEIGHTS_GRAMS = {
  circuit_board: 150,
  battery: 250,
  wire: 50,
  casing: 300,
  heat_sink: 100,
  connector: 20,
};

const RECOVERY_EFFICIENCY = { copper: 85, aluminium: 80, plastic: 60, lithium: 70 };
const MATERIAL_PRICES = { copper: 750, aluminium: 180, iron: 35, plastic: 20, lithium: 1200 };

// toFixed rounds the exact binary value, like Python round() in the backend.
const round = (n, digits) => Number(n.toFixed(digits));

export const COMPONENT_NAMES = Object.keys(COMPONENT_MATERIALS);

/** Returns { quantityResult, estimates, unsupported } like process_detected_components. */
export function estimateFromDetections(detections) {
  const grams = {};
  let totalWeight = 0;

  for (const { component_name: name } of detections) {
    const weight = REFERENCE_WEIGHTS_GRAMS[name];
    totalWeight += weight;
    for (const [material, pct] of Object.entries(COMPONENT_MATERIALS[name])) {
      grams[material] = (grams[material] ?? 0) + (weight * pct) / 100;
    }
  }

  const estimatedMaterials = Object.entries(grams).map(([material, g]) => ({
    material_name: material,
    detected_quantity: round(g / 1000, 4),
    quantity_grams: round(g, 2),
    quantity_unit: 'kg',
  }));

  const estimates = [];
  const unsupported = [];
  for (const m of estimatedMaterials) {
    const efficiency = RECOVERY_EFFICIENCY[m.material_name];
    if (efficiency === undefined) {
      unsupported.push(m.material_name);
      continue;
    }
    const recoverable = (m.detected_quantity * efficiency) / 100;
    estimates.push({
      material_name: m.material_name,
      estimated_quantity: round(recoverable, 3),
      quantity_unit: 'kg',
      recovery_efficiency: efficiency,
      estimated_value: round(recoverable * MATERIAL_PRICES[m.material_name], 2),
      currency: 'INR',
    });
  }

  return {
    quantityResult: {
      estimated_materials: estimatedMaterials,
      total_component_weight_grams: round(totalWeight, 2),
      estimate_method: 'reference_based',
      note: 'Quantities are approximate prototype estimates based on illustrative component weights and material percentages. They are not physically measured.',
    },
    estimates,
    unsupported: [...new Set(unsupported)].sort(),
  };
}

const PARTS_BY_CATEGORY = [
  [/laptop/i, ['circuit_board', 'battery', 'casing', 'heat_sink', 'connector']],
  [/phone|tablet/i, ['circuit_board', 'battery', 'casing', 'connector']],
  [/desktop/i, ['circuit_board', 'casing', 'heat_sink', 'wire', 'connector']],
  [/charger|adapter/i, ['wire', 'connector', 'casing']],
  [/cable/i, ['wire', 'connector']],
  [/battery/i, ['battery']],
];

/** Made-up detections for sample mode, plausible for the device category. No bounding boxes. */
export function sampleDetections(category) {
  const pool = PARTS_BY_CATEGORY.find(([pattern]) => pattern.test(category ?? ''))?.[1] ?? COMPONENT_NAMES;
  const shuffled = [...pool].sort(() => Math.random() - 0.5);
  const count = Math.min(pool.length, 2 + Math.floor(Math.random() * 3));
  return shuffled.slice(0, Math.max(1, count)).map((component_name) => ({
    component_name,
    confidence: round(0.62 + Math.random() * 0.35, 2),
  }));
}
