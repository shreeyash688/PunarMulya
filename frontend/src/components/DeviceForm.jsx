import { CATEGORY_OPTIONS, CONDITION_OPTIONS } from '../lib/devices';
import { SelectField, TextField } from './ui';

/** Controlled device fields (no <form> element), shared by Scan and Inventory. */
export default function DeviceFields({ idPrefix = 'device', values, errors = {}, onChange, disabled = false }) {
  const field = (name) => ({
    id: `${idPrefix}-${name}`,
    value: values[name],
    error: errors[name],
    disabled,
    onChange: (event) => onChange(name, event.target.value),
  });

  // Keep a saved value selectable even if it is not one of the standard options.
  const withCurrent = (options, current) => (current && !options.includes(current) ? [current, ...options] : options);

  return (
    <div className="grid gap-5 sm:grid-cols-2">
      <TextField
        {...field('device_name')}
        label="Device name"
        placeholder="e.g. Dell Inspiron 15"
        maxLength={100}
        className="sm:col-span-2"
        required
      />
      <SelectField {...field('category')} label="Category" options={withCurrent(CATEGORY_OPTIONS, values.category)} required />
      <SelectField
        {...field('condition')}
        label="Condition"
        options={withCurrent(CONDITION_OPTIONS, values.condition)}
        required
      />
      <TextField {...field('brand')} label="Brand (optional)" maxLength={100} />
      <TextField {...field('model')} label="Model (optional)" maxLength={100} />
      <TextField
        {...field('estimated_weight')}
        label="Estimated weight in kg (optional)"
        hint="A rough figure is fine."
        type="number"
        inputMode="decimal"
        min="0"
        step="0.01"
        className="sm:col-span-2"
      />
    </div>
  );
}
