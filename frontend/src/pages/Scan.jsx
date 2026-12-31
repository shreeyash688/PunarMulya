import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Check, LoaderCircle, ScanSearch } from 'lucide-react';
import DeviceFields from '../components/DeviceForm';
import PhotoPicker, { validatePhoto } from '../components/PhotoPicker';
import { Button, Card, ErrorState, FormError, LoadingState, PageHeader, SampleBadge, SegmentSlider, SelectField, focusFirstError, segmentClass, useSegmentSlider } from '../components/ui';
import { apiErrorMessage } from '../lib/api';
import { USE_MOCK } from '../lib/config';
import { EMPTY_DEVICE, deviceSubtitle, toDevicePayload, validateDevice } from '../lib/devices';
import { analyzeScan, createDevice, createScan, getScan, listDevices } from '../lib/endpoints';
import { savePhoto } from '../lib/photoStore';

const STEPS = [
  { key: 'device', label: 'Saving the device' },
  { key: 'scan', label: 'Starting the scan' },
  { key: 'analyze', label: 'Analysing the photo' },
];

export default function Scan() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const presetDeviceId = params.get('device');
  const presetScanId = params.get('scan');

  const [devices, setDevices] = useState([]);
  const [devicesStatus, setDevicesStatus] = useState('loading');
  const [devicesError, setDevicesError] = useState('');

  const [mode, setMode] = useState('new'); // 'new' | 'existing'
  const segRef = useSegmentSlider(mode);
  const [selectedId, setSelectedId] = useState('');
  const [selectError, setSelectError] = useState('');
  const [deviceValues, setDeviceValues] = useState(EMPTY_DEVICE);
  const [deviceErrors, setDeviceErrors] = useState({});

  const [photo, setPhoto] = useState(null);
  const [photoError, setPhotoError] = useState('');

  // A pending scan can still be analysed, so it is reused after a rejected photo.
  const [pendingScan, setPendingScan] = useState(null);
  const [step, setStep] = useState(null);
  const [formError, setFormError] = useState('');

  const loadDevices = useCallback(async () => {
    setDevicesStatus('loading');
    try {
      const list = await listDevices();
      setDevices(list);
      setDevicesStatus('ready');

      let deviceId = presetDeviceId && list.some((d) => d.id === presetDeviceId) ? presetDeviceId : '';
      if (presetScanId) {
        try {
          const scan = await getScan(presetScanId);
          if (scan.scan_status === 'pending') {
            setPendingScan(scan);
            deviceId = scan.device_id;
          }
        } catch {
          // Not usable; a new scan will be created.
        }
      }
      if (deviceId) {
        setMode('existing');
        setSelectedId(deviceId);
      }
    } catch (error) {
      setDevicesError(apiErrorMessage(error, 'Could not load your devices.'));
      setDevicesStatus('error');
    }
  }, [presetDeviceId, presetScanId]);

  useEffect(() => {
    loadDevices();
  }, [loadDevices]);

  const busy = step !== null;

  function updateDevice(name, value) {
    setDeviceValues((v) => ({ ...v, [name]: value }));
    setDeviceErrors((e) => ({ ...e, [name]: undefined }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setFormError('');

    const nextDeviceErrors = mode === 'new' ? validateDevice(deviceValues) : {};
    const nextSelectError = mode === 'existing' && !selectedId ? 'Choose a device.' : '';
    const nextPhotoError = validatePhoto(photo) ?? '';
    setDeviceErrors(nextDeviceErrors);
    setSelectError(nextSelectError);
    setPhotoError(nextPhotoError);
    if (Object.keys(nextDeviceErrors).length || nextSelectError || nextPhotoError) {
      setFormError('Please fix the highlighted fields.');
      focusFirstError(event.currentTarget);
      return;
    }

    // 1. Device
    let deviceId = mode === 'existing' ? selectedId : null;
    if (!deviceId) {
      setStep('device');
      try {
        const device = await createDevice(toDevicePayload(deviceValues));
        deviceId = device.id;
        // Switch to the saved device so a retry never creates a duplicate.
        setDevices((list) => [device, ...list]);
        setMode('existing');
        setSelectedId(device.id);
        setDeviceValues(EMPTY_DEVICE);
      } catch (error) {
        setFormError(apiErrorMessage(error, 'Could not save the device.'));
        setStep(null);
        return;
      }
    }

    // 2. Scan (reuse a pending one for the same device)
    let scanId = pendingScan?.device_id === deviceId ? pendingScan.id : null;
    if (!scanId) {
      setStep('scan');
      try {
        const scan = await createScan(deviceId);
        scanId = scan.id;
        setPendingScan(scan);
      } catch (error) {
        setFormError(apiErrorMessage(error, 'Could not start the scan.'));
        setStep(null);
        return;
      }
    }

    // 3. Analyse
    setStep('analyze');
    savePhoto(scanId, photo);
    try {
      await analyzeScan(scanId, photo);
      navigate(`/scans/${scanId}`);
    } catch (error) {
      // Check what happened to the scan before deciding where to go.
      let current = null;
      try {
        current = await getScan(scanId);
      } catch {
        // Unknown; show the result page, which loads it again.
      }
      if (current?.scan_status === 'pending') {
        setFormError(`${apiErrorMessage(error, 'The photo could not be analysed.')} Choose another photo and try again.`);
        setStep(null);
        return;
      }
      navigate(`/scans/${scanId}`);
    }
  }

  if (devicesStatus === 'loading') {
    return (
      <>
        <PageHeader title="Scan a device" titleClassName="pm-morph-scan" />
        <LoadingState label="Loading your devices" />
      </>
    );
  }

  if (devicesStatus === 'error') {
    return (
      <>
        <PageHeader title="Scan a device" titleClassName="pm-morph-scan" />
        <div className="mt-10">
          <ErrorState title="Couldn’t load your devices" message={devicesError} onRetry={loadDevices} />
        </div>
      </>
    );
  }

  const selectedDevice = devices.find((d) => d.id === selectedId);

  return (
    <>
      <PageHeader
        title="Scan a device"
        titleClassName="pm-morph-scan"
        description="Add the device and a photo. We’ll identify visible parts and estimate the value of recoverable materials."
      />

      {USE_MOCK && (
        <p className="mt-6 flex flex-wrap items-center gap-3 text-ink/80">
          <SampleBadge />
          In sample mode the analysis returns made-up example parts, not a real detection.
        </p>
      )}

      <form onSubmit={handleSubmit} noValidate className="mt-10 grid gap-8 lg:grid-cols-2">
        <Card as="fieldset" disabled={busy} className="min-w-0">
          <legend className="sr-only">Device</legend>
          <h2 className="text-2xl">1. Device</h2>

          {devices.length > 0 && (
            <div ref={segRef} role="radiogroup" aria-label="Device source" className="pm-seg mt-4">
              <SegmentSlider />
              {[
                ['new', 'New device'],
                ['existing', 'Saved device'],
              ].map(([value, label]) => (
                <label
                  key={value}
                  className={`${segmentClass(mode === value)} has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-forest`}
                >
                  <input
                    type="radio"
                    name="device-source"
                    value={value}
                    checked={mode === value}
                    onChange={() => setMode(value)}
                    className="sr-only"
                  />
                  {label}
                </label>
              ))}
            </div>
          )}

          <div className="mt-6">
            {mode === 'new' ? (
              <DeviceFields idPrefix="scan-device" values={deviceValues} errors={deviceErrors} onChange={updateDevice} />
            ) : (
              <>
                <SelectField
                  id="scan-device-select"
                  label="Device"
                  value={selectedId}
                  error={selectError}
                  onChange={(e) => {
                    setSelectedId(e.target.value);
                    setSelectError('');
                  }}
                  options={devices.map((d) => ({ value: d.id, label: d.device_name }))}
                />
                {selectedDevice && (
                  <p className="mt-2 text-muted">
                    {deviceSubtitle(selectedDevice)} · {selectedDevice.condition}
                  </p>
                )}
              </>
            )}
          </div>
        </Card>

        <Card className="min-w-0">
          <h2 className="text-2xl">2. Photo</h2>
          <ul className="mt-3 list-disc space-y-1 pl-5 text-muted">
            <li>Place one device on a plain surface in good light.</li>
            <li>If it’s open, make the board, battery and wires visible.</li>
          </ul>
          <div className="mt-6">
            <PhotoPicker file={photo} onChange={setPhoto} error={photoError} onError={setPhotoError} disabled={busy} scanning={step === 'analyze'} />
          </div>
        </Card>

        <div className="lg:col-span-2">
          <FormError>{formError}</FormError>

          {busy && (
            <ol aria-live="polite" className="mb-4 mt-4 space-y-2">
              {STEPS.map((s) => {
                const index = STEPS.findIndex((x) => x.key === s.key);
                const current = STEPS.findIndex((x) => x.key === step);
                const done = index < current;
                const active = index === current;
                return (
                  <li key={s.key} className={`flex items-center gap-2 ${done || active ? 'text-ink' : 'text-ink/70'}`}>
                    {done ? (
                      <Check size={18} className="text-forest" aria-hidden="true" />
                    ) : active ? (
                      <LoaderCircle size={18} className="animate-spin" aria-hidden="true" />
                    ) : (
                      <span className="inline-block size-[18px]" aria-hidden="true" />
                    )}
                    {s.label}
                    {done && <span className="sr-only">, done</span>}
                  </li>
                );
              })}
            </ol>
          )}

          <div className="mt-4 flex flex-wrap items-center gap-4">
            <Button
              type="submit"
              variant="main"
              size="lg"
              icon={ScanSearch}
              loading={busy}
              loadingText={step === 'analyze' ? 'Analysing…' : 'Saving…'}
            >
              Analyse photo
            </Button>
            <p className="text-sm text-ink/80">Results are approximate estimates, not a selling price.</p>
          </div>
        </div>
      </form>
    </>
  );
}
