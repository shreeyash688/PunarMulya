import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Camera, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import Dialog from '../components/Dialog';
import DeviceFields from '../components/DeviceForm';
import {
  Button,
  ButtonLink,
  Card,
  EmptyState,
  ErrorState,
  FormError,
  LoadingState,
  PageHeader,
  SampleBadge,
  SelectField,
  StatusTag,
} from '../components/ui';
import { apiErrorMessage } from '../lib/api';
import { USE_MOCK } from '../lib/config';
import { CATEGORY_OPTIONS, EMPTY_DEVICE, deviceSubtitle, deviceToValues, toDevicePayload, validateDevice } from '../lib/devices';
import { createDevice, deleteDevice, listDevices, listScans, updateDevice } from '../lib/endpoints';
import { formatDate, rupees } from '../lib/format';
import { fetchScanTotals, groupScansByDevice, latestCompletedScan } from '../lib/inventory';

export default function Inventory() {
  const [state, setState] = useState({ status: 'loading' });
  const [totals, setTotals] = useState({});
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('');
  // Dialogs stay mounted so closing them returns focus to the opener; `key` resets the form on each open.
  const [editor, setEditor] = useState({ open: false, device: null, key: 0 }); // device: 'new' | device
  const [deleter, setDeleter] = useState({ open: false, device: null, key: 0 });
  const openEditor = (device) => setEditor((e) => ({ open: true, device, key: e.key + 1 }));
  const closeEditor = () => setEditor((e) => ({ ...e, open: false }));
  const openDeleter = (device) => setDeleter((d) => ({ open: true, device, key: d.key + 1 }));
  const closeDeleter = () => setDeleter((d) => ({ ...d, open: false }));
  const [notice, setNotice] = useState('');

  const load = useCallback(async () => {
    setState((s) => (s.status === 'ready' ? s : { status: 'loading' }));
    const [devices, scans] = await Promise.allSettled([listDevices(), listScans()]);
    if (devices.status === 'rejected') {
      setState({ status: 'error', error: apiErrorMessage(devices.reason, 'Could not load your devices.') });
      return;
    }
    const scanList = scans.status === 'fulfilled' ? scans.value : null;
    const byDevice = groupScansByDevice(scanList ?? []);
    setState({ status: 'ready', devices: devices.value, byDevice, scansFailed: !scanList });

    const latestIds = devices.value
      .map((d) => latestCompletedScan(byDevice.get(d.id))?.id)
      .filter(Boolean);
    setTotals(await fetchScanTotals(latestIds));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (!notice) return undefined;
    const t = setTimeout(() => setNotice(''), 5000);
    return () => clearTimeout(t);
  }, [notice]);

  const devices = state.devices ?? [];
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return devices.filter((d) => {
      if (category && d.category !== category) return false;
      if (!q) return true;
      return [d.device_name, d.brand, d.model, d.category].some((v) => v?.toLowerCase().includes(q));
    });
  }, [devices, query, category]);

  const inventoryValue = Object.values(totals).reduce((a, b) => a + b, 0);
  const categories = useMemo(() => {
    const used = new Set(devices.map((d) => d.category));
    return [...CATEGORY_OPTIONS.filter((c) => used.has(c)), ...[...used].filter((c) => !CATEGORY_OPTIONS.includes(c))];
  }, [devices]);

  function handleSaved(device, isNew) {
    setState((s) => ({
      ...s,
      devices: isNew ? [device, ...s.devices] : s.devices.map((d) => (d.id === device.id ? device : d)),
    }));
    closeEditor();
    setNotice(isNew ? `${device.device_name} was added.` : `${device.device_name} was updated.`);
  }

  function handleDeleted(device) {
    setState((s) => ({ ...s, devices: s.devices.filter((d) => d.id !== device.id) }));
    closeDeleter();
    setNotice(`${device.device_name} was deleted.`);
  }

  const header = (
    <PageHeader
      title="Inventory"
      description="Devices you have saved. Scan any of them to estimate the value of their recoverable materials."
      actions={
        state.status === 'ready' && devices.length > 0 ? (
          <Button onClick={() => openEditor('new')}>
            <Plus size={18} aria-hidden="true" /> Add device
          </Button>
        ) : null
      }
    />
  );

  if (state.status === 'loading') {
    return (
      <>
        {header}
        <LoadingState label="Loading your devices" />
      </>
    );
  }

  if (state.status === 'error') {
    return (
      <>
        {header}
        <div className="mt-8">
          <ErrorState title="Couldn’t load your inventory" message={state.error} onRetry={load} />
        </div>
      </>
    );
  }

  return (
    <>
      {header}

      <p aria-live="polite" className="sr-only">
        {notice}
      </p>
      {notice && (
        <p className="mt-6 rounded-2xl bg-sage px-4 py-3 text-forest" aria-hidden="true">
          {notice}
        </p>
      )}

      {devices.length === 0 ? (
        <div className="mt-8">
          <EmptyState
            title="No devices yet"
            message="Add a device to keep track of it, or scan one straight away to see what its materials may be worth."
            action={
              <div className="flex flex-wrap justify-center gap-3">
                <Button onClick={() => openEditor('new')}>
                  <Plus size={18} aria-hidden="true" /> Add device
                </Button>
                <ButtonLink to="/scan" variant="secondary">
                  <Camera size={18} aria-hidden="true" /> Scan a device
                </ButtonLink>
              </div>
            }
          />
        </div>
      ) : (
        <>
          <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_2fr] lg:items-end">
            <section aria-label="Inventory summary" className="rounded-3xl bg-mustard p-5">
              <dl className="grid grid-cols-2 gap-4">
                <div className="flex flex-col-reverse">
                  <dt>Devices</dt>
                  <dd className="num text-4xl font-medium">{devices.length}</dd>
                </div>
                <div className="flex flex-col-reverse">
                  <dt>Estimated value</dt>
                  <dd className="num break-words text-4xl font-medium">≈ {rupees(inventoryValue)}</dd>
                </div>
              </dl>
              <p className="mt-3 text-sm">
                Sum of each device’s latest completed scan. An approximation, not a selling price.
              </p>
            </section>

            <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
              <div className="flex-1">
                <label htmlFor="inventory-search" className="block font-medium">
                  Search
                </label>
                <div className="relative mt-1.5">
                  <Search size={18} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-muted" aria-hidden="true" />
                  <input
                    id="inventory-search"
                    type="search"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Name, brand or model"
                    className="block w-full rounded-2xl border border-ink/20 bg-white py-2.5 pl-11 pr-4 focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-forest"
                  />
                </div>
              </div>
              <SelectField
                id="inventory-category"
                label="Category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                options={categories}
                placeholder="All categories"
                className="sm:w-56"
              />
            </div>
          </div>

          {state.scansFailed && (
            <p className="mt-4 text-sm text-clay">Scan details couldn’t be loaded, so scan counts and values are missing.</p>
          )}

          {filtered.length === 0 ? (
            <div className="mt-8">
              <EmptyState
                title="No matching devices"
                message="Try a different search or category."
                action={
                  <Button
                    variant="secondary"
                    onClick={() => {
                      setQuery('');
                      setCategory('');
                    }}
                  >
                    Clear filters
                  </Button>
                }
              />
            </div>
          ) : (
            <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {filtered.map((device) => (
                <li key={device.id}>
                  <DeviceCard
                    device={device}
                    scans={state.byDevice.get(device.id) ?? []}
                    totals={totals}
                    onEdit={() => openEditor(device)}
                    onDelete={() => openDeleter(device)}
                  />
                </li>
              ))}
            </ul>
          )}
          <p className="mt-4 text-sm text-muted">
            Showing {filtered.length} of {devices.length} devices.
          </p>
        </>
      )}

      <DeviceDialog
        key={`edit-${editor.key}`}
        open={editor.open}
        device={editor.device}
        onClose={closeEditor}
        onSaved={handleSaved}
        onMissing={() => {
          closeEditor();
          setNotice('That device no longer exists.');
          load();
        }}
      />
      <DeleteDialog
        key={`delete-${deleter.key}`}
        open={deleter.open}
        device={deleter.device}
        scanCount={deleter.device ? (state.byDevice.get(deleter.device.id) ?? []).length : 0}
        onClose={closeDeleter}
        onDeleted={handleDeleted}
      />
    </>
  );
}

function DeviceCard({ device, scans, totals, onEdit, onDelete }) {
  const latest = scans[0];
  const completed = latestCompletedScan(scans);
  const value = completed ? totals[completed.id] : undefined;

  return (
    <Card as="article" className="flex h-full flex-col">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="break-words text-xl font-medium">{device.device_name}</h2>
          <p className="text-muted">{deviceSubtitle(device)}</p>
        </div>
        {USE_MOCK && <SampleBadge>Sample</SampleBadge>}
      </div>

      <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2 border-t border-ink/10 pt-4 text-sm">
        <div>
          <dt className="text-muted">Condition</dt>
          <dd>{device.condition}</dd>
        </div>
        <div>
          <dt className="text-muted">Weight</dt>
          <dd className="num">{device.estimated_weight != null ? `${device.estimated_weight} kg` : 'Not given'}</dd>
        </div>
        <div>
          <dt className="text-muted">Added</dt>
          <dd className="num">{formatDate(device.created_at, { long: true })}</dd>
        </div>
        <div>
          <dt className="text-muted">Scans</dt>
          <dd className="num">{scans.length}</dd>
        </div>
      </dl>

      <div className="mt-4 flex flex-1 flex-wrap items-end justify-between gap-3">
        {latest ? (
          <Link to={`/scans/${latest.id}`} className="group flex items-center gap-2">
            <StatusTag status={latest.scan_status} />
            <span className="text-sm text-forest underline-offset-4 group-hover:underline">Latest scan</span>
          </Link>
        ) : (
          <span className="text-sm text-muted">Not scanned yet</span>
        )}
        <p className="num text-xl">
          {completed ? (value === undefined ? '…' : `≈ ${rupees(value)}`) : ''}
        </p>
      </div>

      <div className="mt-4 flex flex-wrap gap-2 border-t border-ink/10 pt-4">
        <ButtonLink to={`/scan?device=${device.id}`} variant="secondary" className="px-4 py-2">
          <Camera size={16} aria-hidden="true" /> Scan
        </ButtonLink>
        <Button variant="ghost" className="px-4 py-2" onClick={onEdit} aria-label={`Edit ${device.device_name}`}>
          <Pencil size={16} aria-hidden="true" /> Edit
        </Button>
        <Button variant="dangerGhost" className="px-4 py-2" onClick={onDelete} aria-label={`Delete ${device.device_name}`}>
          <Trash2 size={16} aria-hidden="true" /> Delete
        </Button>
      </div>
    </Card>
  );
}

function DeviceDialog({ open, device, onClose, onSaved, onMissing }) {
  const isNew = device === 'new';
  const [values, setValues] = useState(() => (device && !isNew ? deviceToValues(device) : EMPTY_DEVICE));
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    const nextErrors = validateDevice(values);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;

    setSaving(true);
    setFormError('');
    try {
      const payload = toDevicePayload(values);
      const saved = isNew ? await createDevice(payload) : await updateDevice(device.id, payload);
      onSaved(saved, isNew);
    } catch (error) {
      if (!isNew && error.response?.status === 404) {
        onMissing();
        return;
      }
      setFormError(apiErrorMessage(error, 'Could not save the device.'));
      setSaving(false);
    }
  }

  return (
    <Dialog
      open={open}
      onClose={onClose}
      dismissible={!saving}
      title={isNew ? 'Add a device' : 'Edit device'}
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-6">
        <FormError>{formError}</FormError>
        <DeviceFields
          idPrefix="inventory-device"
          values={values}
          errors={errors}
          disabled={saving}
          onChange={(name, value) => {
            setValues((v) => ({ ...v, [name]: value }));
            setErrors((e) => ({ ...e, [name]: undefined }));
          }}
        />
        <div className="flex flex-wrap justify-end gap-3">
          <Button variant="ghost" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" disabled={saving}>
            {saving ? 'Saving…' : isNew ? 'Add device' : 'Save changes'}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}

function DeleteDialog({ open, device, scanCount, onClose, onDeleted }) {
  const [error, setError] = useState('');
  const [blocked, setBlocked] = useState(scanCount > 0);
  const [deleting, setDeleting] = useState(false);

  async function handleDelete() {
    setDeleting(true);
    setError('');
    try {
      await deleteDevice(device.id);
      onDeleted(device);
    } catch (err) {
      const status = err.response?.status;
      if (status === 404) {
        onDeleted(device); // already gone
        return;
      }
      if (status === 409) setBlocked(true);
      else setError(apiErrorMessage(err, 'Could not delete the device.'));
      setDeleting(false);
    }
  }

  return (
    <Dialog
      open={open}
      onClose={onClose}
      dismissible={!deleting}
      title={blocked ? 'This device can’t be deleted' : 'Delete this device?'}
    >
      {device &&
        (blocked ? (
          <>
            <p>
              <strong>{device.device_name}</strong> has{' '}
              {scanCount > 0 ? `${scanCount} scan${scanCount === 1 ? '' : 's'}` : 'scans or recycling records'} linked to
              it. Devices with scan or recycling history are kept so that history stays complete.
            </p>
            <div className="mt-6 flex justify-end">
              <Button onClick={onClose}>OK</Button>
            </div>
          </>
        ) : (
          <>
            <p>
              <strong>{device.device_name}</strong> will be removed from your inventory. This can’t be undone.
            </p>
            {error && (
              <div className="mt-4">
                <FormError>{error}</FormError>
              </div>
            )}
            <div className="mt-6 flex flex-wrap justify-end gap-3">
              <Button variant="ghost" onClick={onClose} disabled={deleting}>
                Cancel
              </Button>
              <Button variant="danger" onClick={handleDelete} disabled={deleting}>
                <Trash2 size={16} aria-hidden="true" /> {deleting ? 'Deleting…' : 'Delete device'}
              </Button>
            </div>
          </>
        ))}
    </Dialog>
  );
}
