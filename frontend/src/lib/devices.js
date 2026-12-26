// Device fields follow DeviceCreate in backend/app/schemas/device.py.
// category and condition are free text in the backend; fixed options keep data consistent.

export const CATEGORY_OPTIONS = [
  'Laptop',
  'Smartphone',
  'Tablet',
  'Desktop computer',
  'Charger or adapter',
  'Cable',
  'Battery',
  'Other',
];

export const CONDITION_OPTIONS = ['Working', 'Repairable', 'Damaged', 'Not working'];

export const EMPTY_DEVICE = {
  device_name: '',
  category: '',
  brand: '',
  model: '',
  condition: '',
  estimated_weight: '',
};

export function deviceToValues(device) {
  return {
    device_name: device.device_name ?? '',
    category: device.category ?? '',
    brand: device.brand ?? '',
    model: device.model ?? '',
    condition: device.condition ?? '',
    estimated_weight: device.estimated_weight ?? '',
  };
}

export function validateDevice(values) {
  const errors = {};
  if (!values.device_name.trim()) errors.device_name = 'Give the device a name, like “Dell Inspiron 15”.';
  else if (values.device_name.trim().length > 100) errors.device_name = 'Keep the name under 100 characters.';
  if (!values.category) errors.category = 'Choose a category.';
  if (!values.condition) errors.condition = 'Choose a condition.';
  if (values.brand.trim().length > 100) errors.brand = 'Keep the brand under 100 characters.';
  if (values.model.trim().length > 100) errors.model = 'Keep the model under 100 characters.';
  const weight = String(values.estimated_weight).trim();
  if (weight) {
    const n = Number(weight);
    if (!Number.isFinite(n)) errors.estimated_weight = 'Enter a number, like 2.1.';
    else if (n < 0) errors.estimated_weight = 'Weight can’t be negative.';
    else if (n > 1000) errors.estimated_weight = 'That seems too heavy. Enter the weight in kilograms.';
  }
  return errors;
}

/** Full DeviceCreate payload. Empty optional fields are sent as null. */
export function toDevicePayload(values) {
  const optional = (v) => (v.trim() ? v.trim() : null);
  const weight = String(values.estimated_weight).trim();
  return {
    device_name: values.device_name.trim(),
    category: values.category,
    brand: optional(values.brand),
    model: optional(values.model),
    condition: values.condition,
    estimated_weight: weight ? Number(weight) : null,
  };
}

export function deviceSubtitle(device) {
  return [device.brand, device.model].filter(Boolean).join(' ') || device.category;
}
