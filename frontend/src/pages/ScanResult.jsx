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
import { useCountUp } from '../lib/motion';
import { getPhoto } from '../lib/photoStore';
import { normaliseDetections } from '../lib/scans';

// Shades of the brand green for the material breakdown, largest share first.
const SHARE_COLOURS = [
  'var(--color-forest)',
  'color-mix(in srgb, var(--color-forest) 72%, white)',
  'color-mix(in srgb, var(--color-forest) 50%, white)',
  'color-mix(in srgb, var(--color-forest) 32%, white)',
  'color-mix(in srgb, var(--color-ink) 22%, white)',
];

/** Visible ₹ figure that counts up once; screen readers get the final value immediately. */
function CountUpRupees({ value }) {
  const shown = useCountUp(value);
  return (
    <>
      <span aria-hidden="true">≈ <span className="whitespace-nowrap">{rupees(shown)}</span></span>
      <span className="sr-only">≈ {rupees(value)}</span>
    </>
  );
}

/** Stacked bar of each material's share of the estimated value. The table below has the same figures in text. */
function ShareBar({ shares }) {
  return (
    <div className="mt-4" aria-hidden="true">
      <div className="fx-fill flex h-3 gap-0.5 overflow-hidden rounded-full bg-sage">
        {shares.map((m) => (
          <span key={m.id} className="h-full" style={{ width: `${m.share * 100}%`, background: m.colour }} />
        ))}
      </div>
    </div>
  );
}

function Swatch({ colour }) {
  if (!colour) return null;
  return <span className="mr-2 inline-block size-2.5 shrink-0 rounded-full align-middle" style={{ background: colour }} aria-hidden="true" />;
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
        <ButtonLink to="/scan" className="mt-10">
          Scan a device
        </ButtonLink>
      </>
    );
  }

  if (state.status === 'error') {
    return (
      <>
        <PageHeader title="Scan result" />
        <div className="mt-10">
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
    <div
      className={`mt-10 max-w-2xl rounded-3xl border bg-white p-6 sm:p-8 ${tone === 'error' ? 'border-clay/30' : 'border-ink/8'}`}
    >
      <div className="flex items-start gap-3">
        <Icon size={24} className={`mt-1 shrink-0 ${tone === 'error' ? 'text-clay' : 'text-muted'}`} aria-hidden="true" />
        <div className="min-w-0">
          <h2 className={`text-2xl ${tone === 'error' ? 'text-clay' : ''}`}>{title}</h2>
          <p className="mt-2">{message}</p>
          {detail && <p className="mt-2 text-muted">{detail}</p>}
          {action && <div className="mt-6">{action}</div>}
        </div>
      </div>
    </div>
  );
}

function CompletedResult({ scan, estimates, estimatesError, photoUrl, onRetry }) {
  const detections = normaliseDetections(scan.detection_results);
  const boxes = detections.filter(hasBox);
  const total = (estimates ?? []).reduce((sum, e) => sum + (Number(e.estimated_value) || 0), 0);
  const sample = USE_MOCK || scan.model_version === 'sample-data';
  // Share of the total per material, for the breakdown bar and the colour dots in the table.
  const shares =
    total > 0
      ? [...(estimates ?? [])]
          .filter((e) => Number(e.estimated_value) > 0)
          .sort((a, b) => b.estimated_value - a.estimated_value)
          .map((e, i) => ({ id: e.id, share: e.estimated_value / total, colour: SHARE_COLOURS[Math.min(i, SHARE_COLOURS.length - 1)] }))
      : [];
  const colourOf = (id) => shares.find((m) => m.id === id)?.colour;

  return (
    <div className="mt-10 grid gap-8 lg:grid-cols-[1fr_1.15fr]">
      <div className="min-w-0 space-y-8">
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
                  className="fx-pop absolute border-2 border-forest"
                  style={{
                    '--delay': `${150 + i * 140}ms`,
                    left: `${d.bbox.x * 100}%`,
                    top: `${d.bbox.y * 100}%`,
                    width: `${d.bbox.width * 100}%`,
                    height: `${d.bbox.height * 100}%`,
                  }}
                >
                  <span className="absolute -top-px left-0 -translate-y-full bg-forest px-1.5 text-sm text-white">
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
                <li key={`${d.component_name}-${i}`} className="fx-reveal py-3" style={{ '--delay': `${150 + i * 140}ms` }}>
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

      <div className="min-w-0 space-y-8">
        {estimatesError ? (
          <ErrorState title="Couldn’t load the estimates" message={estimatesError} onRetry={onRetry} />
        ) : estimates.length === 0 ? (
          <EmptyState
            title="No material values estimated"
            message="None of the detected parts contain materials with a reference price."
          />
        ) : (
          <>
            <section aria-labelledby="value-heading" className="rounded-3xl bg-mustard p-6 sm:p-8">
              <h2 id="value-heading" className="text-xl">
                Estimated recoverable material value
              </h2>
              <p className="num mt-2 text-[2.75rem] leading-none tracking-tight sm:text-6xl">
                <CountUpRupees value={total} />
              </p>
              <p className="mt-4">
                An approximate figure from reference weights and prices. It is not a selling price or an offer, and recycler
                offers may differ.
              </p>
            </section>

            <Card>
              <h2 className="text-2xl">By material</h2>
              {shares.length > 1 && <ShareBar shares={shares} />}
              {/* Phones: one block per material, so nothing needs sideways scrolling. */}
              <ul className="num mt-4 divide-y divide-ink/10 sm:hidden">
                {estimates.map((e) => (
                  <li key={e.id} className="py-4">
                    <div className="flex items-baseline justify-between gap-3">
                      <span className="text-lg">
                        <Swatch colour={shares.length > 1 && colourOf(e.id)} />
                        {capitalise(e.material_name)}
                      </span>
                      <span className="whitespace-nowrap text-lg">
                        {e.estimated_value === null ? '—' : `≈ ${rupees(e.estimated_value)}`}
                      </span>
                    </div>
                    <p className="mt-1 text-sm text-muted">
                      {formatQuantity(e.estimated_quantity, e.quantity_unit)} recoverable · {percent(e.recovery_efficiency)}{' '}
                      recovery rate
                    </p>
                  </li>
                ))}
              </ul>
              <div className="-mx-2 mt-4 hidden overflow-x-auto sm:block">
                <table className="num w-full text-left">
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
                        <th scope="row" className="px-2 py-3 font-normal">
                          <Swatch colour={shares.length > 1 && colourOf(e.id)} />
                          {capitalise(e.material_name)}
                        </th>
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

        <details className="rounded-3xl border border-ink/8 bg-white px-6 py-2 sm:px-8">
          <summary className="cursor-pointer py-3 font-medium">How this estimate is made</summary>
          <ul className="mt-3 list-disc space-y-1.5 pl-5 text-muted">
            <li>Each detected part is given a reference weight and a typical material mix.</li>
            <li>A recovery rate is applied, then a reference price per kg.</li>
            <li>Mixed or minor materials without a reference price are left out.</li>
            <li>A photo can’t show hidden parts or exact weights, so treat this as a rough guide.</li>
          </ul>
          <p className="mb-4 mt-3 text-muted">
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
