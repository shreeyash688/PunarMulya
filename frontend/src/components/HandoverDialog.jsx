import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Recycle } from 'lucide-react';
import Dialog from './Dialog';
import { Button, FormError, LoadingState, SelectField, TextField, fieldClass, focusFirstError } from './ui';
import { apiErrorMessage } from '../lib/api';
import { createRecyclingRecord, listDevices } from '../lib/endpoints';

const todayIso = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

/** Records that the user handed a device to a recycler (POST /recycling-records/). Status starts as pending. */
export default function HandoverDialog({ open, recycler, onClose, onCreated }) {
  const [devices, setDevices] = useState(null);
  const [loadError, setLoadError] = useState('');
  const [deviceId, setDeviceId] = useState('');
  const [date, setDate] = useState('');
  const [notes, setNotes] = useState('');
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    let active = true;
    setLoadError('');
    listDevices()
      .then((list) => active && setDevices(list))
      .catch((error) => active && setLoadError(apiErrorMessage(error, 'Could not load your devices.')));
    return () => {
      active = false;
    };
  }, [open]);

  async function handleSubmit(event) {
    event.preventDefault();
    const nextErrors = {};
    if (!deviceId) nextErrors.device = 'Choose the device you handed over.';
    if (date && date > todayIso()) nextErrors.date = 'The handover date can’t be in the future.';
    if (notes.length > 500) nextErrors.notes = 'Keep notes under 500 characters.';
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) {
      focusFirstError(event.currentTarget);
      return;
    }

    setSaving(true);
    setFormError('');
    try {
      const record = await createRecyclingRecord({
        device_id: deviceId,
        recycler_id: recycler.id,
        // Midday local time, so the date can't shift a day when shown in another time zone.
        handover_date: date ? new Date(`${date}T12:00:00`).toISOString() : null,
        notes: notes.trim() || null,
      });
      onCreated(record, devices.find((d) => d.id === deviceId));
    } catch (error) {
      setFormError(apiErrorMessage(error, 'Could not record the handover.'));
      setSaving(false);
    }
  }

  return (
    <Dialog
      open={open}
      onClose={onClose}
      dismissible={!saving}
      title="Record a handover"
      description={recycler ? `To ${recycler.name}, ${recycler.city}` : undefined}
    >
      {loadError ? (
        <FormError>{loadError}</FormError>
      ) : devices === null ? (
        <LoadingState label="Loading your devices" />
      ) : devices.length === 0 ? (
        <p>
          You haven’t saved any devices yet.{' '}
          <Link to="/inventory" className="text-forest underline underline-offset-4">
            Add one in your inventory
          </Link>{' '}
          first.
        </p>
      ) : (
        <form onSubmit={handleSubmit} noValidate className="space-y-6">
          <FormError>{formError}</FormError>
          <p className="text-muted">
            This keeps a record that you gave the device to this recycler. Its status starts as{' '}
            <strong className="font-medium text-ink">Pending</strong>, and only the recycler or an administrator can update
            it.
          </p>
          <SelectField
            id="handover-device"
            label="Device"
            value={deviceId}
            error={errors.device}
            disabled={saving}
            onChange={(e) => {
              setDeviceId(e.target.value);
              setErrors((x) => ({ ...x, device: undefined }));
            }}
            options={devices.map((d) => ({ value: d.id, label: d.device_name }))}
          />
          <TextField
            id="handover-date"
            label="Handover date (optional)"
            type="date"
            max={todayIso()}
            value={date}
            error={errors.date}
            disabled={saving}
            onChange={(e) => {
              setDate(e.target.value);
              setErrors((x) => ({ ...x, date: undefined }));
            }}
          />
          <div>
            <label htmlFor="handover-notes" className="block font-medium">
              Notes (optional)
            </label>
            <textarea
              id="handover-notes"
              rows={3}
              maxLength={500}
              value={notes}
              disabled={saving}
              onChange={(e) => setNotes(e.target.value)}
              aria-invalid={errors.notes ? true : undefined}
              aria-describedby={errors.notes ? 'handover-notes-error' : undefined}
              className={fieldClass(errors.notes, 'mt-1.5')}
              placeholder="e.g. receipt number, who collected it"
            />
            {errors.notes && (
              <p id="handover-notes-error" className="mt-1.5 text-sm text-clay">
                {errors.notes}
              </p>
            )}
          </div>
          <div className="flex flex-wrap justify-end gap-3">
            <Button variant="secondary" onClick={onClose} disabled={saving}>
              Cancel
            </Button>
            <Button type="submit" icon={Recycle} loading={saving}>
              Record handover
            </Button>
          </div>
        </form>
      )}
    </Dialog>
  );
}
