const inr = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 2,
});

/** Format an estimated value. Returns null for missing values so callers choose the wording. */
export function rupees(value) {
  if (value === null || value === undefined || Number.isNaN(Number(value))) return null;
  return inr.format(Number(value));
}

const shortDate = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short' });
const longDate = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });

export function formatDate(value, { long = false } = {}) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return (long ? longDate : shortDate).format(date);
}

const COMPONENT_LABELS = {
  circuit_board: 'Circuit board',
  battery: 'Battery',
  wire: 'Wire',
  casing: 'Casing',
  heat_sink: 'Heat sink',
  connector: 'Connector',
};

export function componentLabel(name) {
  if (!name) return '';
  return COMPONENT_LABELS[name] ?? name.replaceAll('_', ' ').replace(/^\w/, (c) => c.toUpperCase());
}

/** Small kg amounts read better in grams. */
export function formatQuantity(quantity, unit = 'kg') {
  if (quantity === null || quantity === undefined) return '—';
  const n = Number(quantity);
  if (unit === 'kg' && n < 1) return `${Math.round(n * 1000).toLocaleString('en-IN')} g`;
  return `${n.toLocaleString('en-IN', { maximumFractionDigits: 3 })} ${unit}`;
}

export function percent(value, { fromFraction = false } = {}) {
  if (value === null || value === undefined) return '—';
  const n = fromFraction ? Number(value) * 100 : Number(value);
  return `${Math.round(n)}%`;
}

export function capitalise(text) {
  if (!text) return '';
  return text.charAt(0).toUpperCase() + text.slice(1);
}
