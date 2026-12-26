import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { AlertCircle, Camera, Clock, RefreshCw } from 'lucide-react';
import {
  Button,
  ButtonLink,
  Card,
  EmptyState,
  ErrorState,
  LoadingState,
  PageHeader,
  SampleBadge,
  StatusTag,
} from '../components/ui';
import { apiErrorMessage } from '../lib/api';
import { USE_MOCK } from '../lib/config';
import { deviceSubtitle } from '../lib/devices';
import { getDevice, getScan, getScanEstimates } from '../lib/endpoints';
import { capitalise, componentLabel, formatDate, formatQuantity, percent, rupees } from '../lib/format';
import { getPhoto } from '../lib/photoStore';

/** detection_results is a list today; accept { detections: [...] } too in case the AI module wraps it. */
export function normaliseDetections(results) {
  const list = Array.isArray(results) ? results : Array.isArray(results?.detections) ? results.detections : [];
  return list
    .filter((d) => d && typeof d.component_name === 'string')
    .sort((a, b) => (b.confidence ?? 0) - (a.confidence ?? 0));
}

/** Only draws boxes the model actually returned (normalised 0–1 x, y, width, height). */
function hasBox(d) {
  const b = d.bbox;
  return b && [b.x, b.y, b.width, b.height].every((n) => typeof n === 'number' && n >= 0 && n <= 1);
}

export default function ScanResult() {
  const { scanId } = useParams();
  const [state, setState] = useState({ status: 'loading' });

  const load = useCallback(async () => {
    setState({ status: 'loading' });
    let scan;
    try {
      scan = await getScan(scanId);
    } catch (error) {
      const notFound = error.response?.status === 404 || error.response?.status === 422;
      setState({ status: notFound ? 'notfound' : 'error', error: apiErrorMessage(error, 'Could not load this scan.') });
      return;
    }
    const [estimates, device] = await Promise.allSettled([getScanEstimates(scanId), getDevice(scan.device_id)]);
    setState({
      status: 'ready',
      scan,
      device: device.status === 'fulfilled' ? device.value : null,
      estimates: estimates.status === 'fulfilled' ? estimates.value : null,
      estimatesError: estimates.status === 'rejected' ? apiErrorMessage(estimates.reason, 'Could not load the estimates.') : '',
    });
  }, [scanId]);

  useEffect(() => {
    load();
  }, [load]);

  const photo = getPhoto(scanId);
  const [photoUrl, setPhotoUrl] = useState(null);
  useEffect(() => {
    if (!photo) {
      setPhotoUrl(null);
      return undefined;
    }
    const url = URL.createObjectURL(photo);
    setPhotoUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [photo]);

  if (state.status === 'loading') {
    return (
      <>
        <PageHeader title="Scan result" />
        <LoadingState label="Loading the scan" />
      </>
    );
  }

  if (state.status === 'notfound') {
    return (
      <>
        <PageHeader title="Scan not found" description="It may have been removed, or it belongs to another account." />
        <ButtonLink to="/scan" className="mt-8">
          Scan a device
        </ButtonLink>
      </>
    );
  }

  if (state.status === 'error') {
    return (
      <>
        <PageHeader title="Scan result" />
        <div className="mt-8">
          <ErrorState title="Couldn’t load this scan" message={state.error} onRetry={load} />
        </div>
      </>
    );
  }

  const { scan, device, estimates, estimatesError } = state;
  const newScanLink = `/scan?device=${scan.device_id}`;

  return (
    <>
      <PageHeader
        title={device?.device_name ?? 'Scan result'}
        description={
          <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
            {device && <span>{deviceSubtitle(device)}</span>}
            <span>Scanned {formatDate(scan.scanned_at, { long: true })}</span>
            <StatusTag status={scan.scan_status} />
          </span>
        }
        actions={
          <ButtonLink to="/scan" variant="secondary">
            <Camera size={18} aria-hidden="true" /> Scan another device
          </ButtonLink>
        }
      />

      {scan.scan_status === 'completed' && (
        <CompletedResult scan={scan} estimates={estimates} estimatesError={estimatesError} photoUrl={photoUrl} onRetry={load} />
      )}

      {scan.scan_status === 'failed' && (
        <StatusPanel
          icon={AlertCircle}
          tone="error"
          title="The analysis didn’t finish"
          message={scan.error_message || 'The photo could not be analysed.'}
          detail="A scan can’t be retried once it has failed. Start a new scan for the same device; your device details are kept."
          action={<ButtonLink to={newScanLink}>Start a new scan</ButtonLink>}
        />
      )}

      {scan.scan_status === 'pending' && (
        <StatusPanel
          icon={Camera}
          title="No photo analysed yet"
          message="This scan is waiting for a photo."
          action={<ButtonLink to={`${newScanLink}&scan=${scan.id}`}>Add a photo</ButtonLink>}
        />
      )}

      {scan.scan_status === 'processing' && (
        <StatusPanel
          icon={Clock}
          title="Still analysing"
          message="The photo is being processed. Check again in a moment."
          action={
            <Button variant="secondary" onClick={load}>
              <RefreshCw size={16} aria-hidden="true" /> Check again
            </Button>
          }
        />
      )}
    </>
  );
}

function StatusPanel({ icon: Icon, tone, title, message, detail, action }) {
  return (
    <Card className={`mt-8 max-w-2xl ${tone === 'error' ? 'ring-1 ring-clay/30' : ''}`}>
      <div className="flex items-start gap-3">
        <Icon size={24} className={`mt-1 shrink-0 ${tone === 'error' ? 'text-clay' : 'text-muted'}`} aria-hidden="true" />
        <div className="min-w-0">
          <h2 className={`text-2xl ${tone === 'error' ? 'text-clay' : ''}`}>{title}</h2>
          <p className="mt-2">{message}</p>
          {detail && <p className="mt-2 text-muted">{detail}</p>}
          {action && <div className="mt-5">{action}</div>}
        </div>
      </div>
    </Card>
  );
}

function CompletedResult({ scan, estimates, estimatesError, photoUrl, onRetry }) {
  const detections = normaliseDetections(scan.detection_results);
  const boxes = detections.filter(hasBox);
  const total = (estimates ?? []).reduce((sum, e) => sum + (Number(e.estimated_value) || 0), 0);
  const sample = USE_MOCK || scan.model_version === 'sample-data';

  return (
    <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_1.15fr]">
      <div className="min-w-0 space-y-6">
        <Card>
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-2xl">Detected parts</h2>
            {sample && <SampleBadge />}
          </div>

          {photoUrl ? (
            <div className="relative mt-4 overflow-hidden rounded-2xl bg-ivory">
              <img src={photoUrl} alt="Photo used for this scan" className="block w-full" />
              {boxes.map((d, i) => (
                <div
                  key={i}
                  className="absolute border-2 border-mustard"
                  style={{
                    left: `${d.bbox.x * 100}%`,
                    top: `${d.bbox.y * 100}%`,
                    width: `${d.bbox.width * 100}%`,
                    height: `${d.bbox.height * 100}%`,
                  }}
                >
                  <span className="absolute -top-px left-0 -translate-y-full bg-mustard px-1.5 text-sm text-ink">
                    {componentLabel(d.component_name)}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="mt-2 text-sm text-muted">
              Photos aren’t stored on the server, so the photo is only shown right after a scan in this tab.
            </p>
          )}
          {photoUrl && boxes.length === 0 && detections.length > 0 && (
            <p className="mt-2 text-sm text-muted">The model doesn’t return part locations yet, so no boxes are drawn.</p>
          )}

          {detections.length === 0 ? (
            <p className="mt-4 text-muted">No supported parts were detected in this photo.</p>
          ) : (
            <ul className="mt-4 divide-y divide-ink/10">
              {detections.map((d, i) => (
                <li key={`${d.component_name}-${i}`} className="py-3">
                  <div className="flex items-baseline justify-between gap-3">
                    <span className="text-lg">{componentLabel(d.component_name)}</span>
                    {typeof d.confidence === 'number' && (
                      <span className="num text-muted">{percent(d.confidence, { fromFraction: true })} confidence</span>
                    )}
                  </div>
                  {typeof d.confidence === 'number' && (
                    <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-sage" aria-hidden="true">
                      <div className="h-full rounded-full bg-forest" style={{ width: `${Math.round(d.confidence * 100)}%` }} />
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}
          {scan.model_version && (
            <p className="mt-3 text-sm text-muted">Model: {scan.model_version}</p>
          )}
        </Card>
      </div>

      <div className="min-w-0 space-y-6">
        {estimatesError ? (
          <ErrorState title="Couldn’t load the estimates" message={estimatesError} onRetry={onRetry} />
        ) : estimates.length === 0 ? (
          <EmptyState
            title="No material values estimated"
            message="None of the detected parts contain materials with a reference price."
          />
        ) : (
          <>
            <section aria-labelledby="value-heading" className="rounded-3xl bg-mustard p-6">
              <h2 id="value-heading" className="text-lg">
                Estimated recoverable material value
              </h2>
              <p className="num mt-1 text-5xl tracking-tight sm:text-6xl">≈ {rupees(total)}</p>
              <p className="mt-3">
                An approximate figure from reference weights and prices. It is not a selling price or an offer, and recycler
                offers may differ.
              </p>
            </section>

            <Card>
              <h2 className="text-2xl">By material</h2>
              <div className="-mx-2 mt-4 overflow-x-auto">
                <table className="num w-full min-w-[20rem] text-left">
                  <caption className="sr-only">Estimated recoverable quantity and value for each material</caption>
                  <thead className="text-sm text-muted">
                    <tr>
                      <th scope="col" className="px-2 pb-2 font-normal">Material</th>
                      <th scope="col" className="px-2 pb-2 text-right font-normal">Recoverable</th>
                      <th scope="col" className="px-2 pb-2 text-right font-normal">Recovery rate</th>
                      <th scope="col" className="px-2 pb-2 text-right font-normal">Value</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-ink/10">
                    {estimates.map((e) => (
                      <tr key={e.id}>
                        <th scope="row" className="px-2 py-3 font-normal">{capitalise(e.material_name)}</th>
                        <td className="px-2 py-3 text-right">{formatQuantity(e.estimated_quantity, e.quantity_unit)}</td>
                        <td className="px-2 py-3 text-right">{percent(e.recovery_efficiency)}</td>
                        <td className="px-2 py-3 text-right">
                          {e.estimated_value === null ? '—' : `≈ ${rupees(e.estimated_value)}`}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          </>
        )}

        <details className="rounded-3xl bg-white/60 p-5">
          <summary className="cursor-pointer font-medium">How this estimate is made</summary>
          <ul className="mt-3 list-disc space-y-1.5 pl-5 text-muted">
            <li>Each detected part is given a reference weight and a typical material mix.</li>
            <li>A recovery rate is applied, then a reference price per kg.</li>
            <li>Mixed or minor materials without a reference price are left out.</li>
            <li>A photo can’t show hidden parts or exact weights, so treat this as a rough guide.</li>
          </ul>
          <p className="mt-3 text-muted">
            Ready to recycle?{' '}
            <Link to="/recyclers" className="text-forest underline underline-offset-4">
              Find a verified recycler
            </Link>
            .
          </p>
        </details>
      </div>
    </div>
  );
}
