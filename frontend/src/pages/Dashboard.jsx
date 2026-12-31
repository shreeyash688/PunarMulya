import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, ArrowRight, Camera, Check } from 'lucide-react';
import { useAuth } from '../auth/AuthProvider';
import LeavesBackdrop from '../components/LeavesBackdrop';
import ShopCard from '../components/ShopCard';
import { ButtonLink, Card, ErrorState, LoadingState, StatusTag, useDocumentTitle } from '../components/ui';
import { apiErrorMessage } from '../lib/api';
import { getDashboardSummary, listDevices, listScans } from '../lib/endpoints';
import { capitalise, formatDate, rupees } from '../lib/format';
import { fetchScanTotals } from '../lib/inventory';
import { RECYCLING_STATUSES, partsSummary } from '../lib/scans';

const RECENT_COUNT = 5;

export default function Dashboard() {
  const { profile } = useAuth();
  const firstName = profile?.full_name?.split(/\s+/)[0] ?? '';
  const [state, setState] = useState({ status: 'loading' });
  const [totals, setTotals] = useState({});

  const load = useCallback(async () => {
    setState({ status: 'loading' });
    const [summary, scans, devices] = await Promise.allSettled([getDashboardSummary(), listScans(), listDevices()]);
    if (summary.status === 'rejected') {
      setState({ status: 'error', error: apiErrorMessage(summary.reason, 'Could not load your dashboard.') });
      return;
    }
    const recent = scans.status === 'fulfilled' ? scans.value.slice(0, RECENT_COUNT) : null;
    const deviceNames = Object.fromEntries(
      (devices.status === 'fulfilled' ? devices.value : []).map((d) => [d.id, d.device_name]),
    );
    setState({ status: 'ready', summary: summary.value, recent, deviceNames });
    if (recent) {
      setTotals(await fetchScanTotals(recent.filter((s) => s.scan_status === 'completed').map((s) => s.id)));
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useDocumentTitle('Dashboard');

  // Every state of the page starts with this, so the leaves show while loading too.
  const greeting = (
    <>
      <LeavesBackdrop />
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-ink/10 pb-6">
        <h1 tabIndex={-1} className="text-[2.25rem] leading-[1.1] tracking-[-0.02em] outline-none sm:text-[2.5rem]">
          {firstName ? (
            <>
              Hi, <BrushName>{firstName}</BrushName>
            </>
          ) : (
            'Welcome'
          )}
        </h1>
        <ButtonLink to="/scan" className="px-6 py-3 text-lg">
          <Camera size={20} aria-hidden="true" /> Scan a device
        </ButtonLink>
      </div>
    </>
  );

  if (state.status === 'loading') {
    return (
      <div className="relative isolate">
        {greeting}
        <LoadingState label="Loading your dashboard" />
      </div>
    );
  }

  if (state.status === 'error') {
    return (
      <div className="relative isolate">
        {greeting}
        <div className="mt-10">
          <ErrorState title="Couldn’t load your dashboard" message={state.error} onRetry={load} />
        </div>
      </div>
    );
  }

  const { summary, recent, deviceNames } = state;
  const scanCounts = summary.scan_summary ?? {};
  const hasEstimate = (scanCounts.completed ?? 0) > 0;
  // Scans that still need attention, shown on the summary card (real counts only).
  const attention = [
    ['failed', scanCounts.failed ?? 0],
    ['pending', scanCounts.pending ?? 0],
    ['processing', scanCounts.processing ?? 0],
  ].filter(([, n]) => n > 0);

  return (
    <>
      {/* Rows 1 and 2 share one positioned band, so the faint leaves stay behind them only. */}
      <div className="relative isolate">
        {greeting}

        {/* ROW 2: one summary card */}
        <section
          aria-labelledby="value-heading"
          className="mt-8 grid gap-6 rounded-3xl border border-ink/8 bg-white/80 p-6 sm:p-8 lg:grid-cols-[1fr_auto] lg:items-center lg:gap-10"
        >
          <div className="min-w-0">
            <h2 id="value-heading" className="text-muted">
              Estimated material value
            </h2>
            {hasEstimate ? (
              <p className="num mt-1 text-[2.75rem] leading-none tracking-tight sm:text-6xl">
                ≈ <span className="whitespace-nowrap">{rupees(summary.total_material_value)}</span>
              </p>
            ) : (
              <p className="mt-1 text-3xl leading-tight sm:text-4xl">No estimate yet</p>
            )}
            <p className="mt-3 text-ink/80">
              {hasEstimate
                ? 'From your completed scans. An approximate estimate, not a selling price.'
                : 'Complete a scan to see an approximate value for its recoverable materials.'}
            </p>
          </div>

          <div className="rounded-3xl bg-mustard p-6 lg:min-w-[26rem]">
            <dl className="grid grid-cols-3 gap-2">
              {[
                ['Devices', summary.total_devices],
                ['Scans', summary.total_scans],
                ['Handovers', summary.total_recycling_records],
              ].map(([label, n]) => (
                <div key={label} className="flex flex-col-reverse">
                  <dt>{label}</dt>
                  <dd className="num text-4xl font-medium">{n}</dd>
                </div>
              ))}
            </dl>
            {attention.length > 0 && (
              <p className="mt-4 flex flex-wrap items-center gap-x-3 border-t border-ink/15 pt-3">
                <AlertCircle size={18} className="shrink-0" aria-hidden="true" />
                <span className="num">
                  {attention.map(([status, n]) => `${n} ${status === 'processing' ? 'analysing' : status}`).join(' · ')}
                </span>
                <Link to="/history" className="inline-flex min-h-11 items-center font-medium underline underline-offset-4">
                  Review in History
                </Link>
              </p>
            )}
          </div>
        </section>
      </div>

      {/* ROW 3: progress, hidden once every step is done */}
      <Progress summary={summary} />

      {/* ROW 4 */}
      <div className="mt-8 grid gap-6 lg:grid-cols-12 lg:gap-8">
        <section aria-labelledby="recent-heading" className="lg:col-span-8">
          <Card padding="p-0" className="flex h-full flex-col">
            <div className="flex items-center justify-between gap-3 px-6 pt-5 pb-3">
              <h2 id="recent-heading" className="text-2xl">
                Recent scans
              </h2>
              {recent?.length > 0 && (
                <Link to="/history" className="inline-flex min-h-11 items-center gap-1.5 text-forest underline-offset-4 hover:underline">
                  View all <ArrowRight size={16} aria-hidden="true" />
                </Link>
              )}
            </div>

            {recent === null ? (
              <div className="px-6 pb-6">
                <ErrorState title="Recent scans unavailable" message="Your scans couldn’t be loaded." onRetry={load} />
              </div>
            ) : recent.length === 0 ? (
              <div className="flex flex-1 flex-col items-center justify-center gap-4 px-6 pt-4 pb-10 text-center">
                <span className="grid size-12 place-items-center rounded-full bg-sage text-forest">
                  <Camera size={22} aria-hidden="true" />
                </span>
                <div>
                  <p className="text-xl font-medium">No scans yet</p>
                  <p className="mt-1 text-muted">
                    Add a device and a photo. You’ll see the parts found and an approximate material value.
                  </p>
                </div>
                <ButtonLink to="/scan">
                  <Camera size={18} aria-hidden="true" /> Scan a device
                </ButtonLink>
              </div>
            ) : (
              <>
                <ul className="fx-stagger border-t border-ink/10">
                  {recent.map((s) => (
                    <li key={s.id} className="border-b border-ink/10 last:border-b-0">
                      <ScanRow scan={s} name={deviceNames[s.device_id] ?? 'Device'} total={totals[s.id]} />
                    </li>
                  ))}
                </ul>
                {/* With only a few scans the card is taller than its rows: use the space for the next scan. */}
                {recent.length < 3 && (
                  <div className="flex flex-1 flex-col items-center justify-center gap-2 border-t border-ink/10 px-6 py-6 text-center">
                    <p className="text-muted">Each scan adds its parts and an approximate value here.</p>
                    <Link to="/scan" className="inline-flex min-h-11 items-center gap-1.5 text-forest underline-offset-4 hover:underline">
                      <Camera size={16} aria-hidden="true" /> Scan another device
                    </Link>
                  </div>
                )}
              </>
            )}
          </Card>
        </section>

        <div className="flex flex-col gap-6 lg:col-span-4">
          <Breakdown
            className="lg:flex-1"
            title="Handover status"
            counts={summary.recycling_summary}
            order={RECYCLING_STATUSES}
            empty="No handovers yet. Hand a scanned device to a verified recycler."
            link={{ to: '/recyclers', label: 'Find a recycler' }}
          />
          <ShopCard />
        </div>
      </div>
    </>
  );
}

/** One compact row in "Recent scans": device, parts, date, status and value. The whole row is a link. */
function ScanRow({ scan, name, total }) {
  const value = scan.scan_status !== 'completed' ? '' : total === undefined ? '…' : `≈ ${rupees(total)}`;
  return (
    <Link
      to={`/scans/${scan.id}`}
      className="group grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1 px-6 py-3.5 transition-colors duration-150 hover:bg-ivory focus-visible:bg-ivory sm:grid-cols-[minmax(0,1.1fr)_minmax(0,1.6fr)_5.5rem_6.5rem_6.5rem]"
    >
      <span className="min-w-0 truncate font-medium group-hover:text-forest">{name}</span>
      <span className="justify-self-end sm:order-4 sm:justify-self-start">
        <StatusTag status={scan.scan_status} />
      </span>
      <span className="min-w-0 truncate text-sm text-muted sm:order-2" title={partsSummary(scan)}>
        {partsSummary(scan)}
      </span>
      <span className="num hidden text-sm text-muted sm:order-3 sm:block">{formatDate(scan.scanned_at)}</span>
      <span className="num justify-self-end whitespace-nowrap text-lg sm:order-5">
        {value}
        <span className="sr-only sm:hidden">, {formatDate(scan.scanned_at)}</span>
      </span>
      <span className="num col-span-2 -mt-1 text-sm text-muted sm:hidden" aria-hidden="true">
        {formatDate(scan.scanned_at)}
      </span>
    </Link>
  );
}

/**
 * Slim three-step progress from the user's real summary. Done steps are ticked;
 * the next step links to its page. Hidden once all three are done.
 */
function Progress({ summary }) {
  const steps = [
    { label: 'Scan', to: '/scan', done: summary.total_scans > 0 },
    { label: 'See value', to: '/history', done: (summary.scan_summary?.completed ?? 0) > 0 },
    { label: 'Hand over', to: '/recyclers', done: summary.total_recycling_records > 0 },
  ];
  const next = steps.findIndex((s) => !s.done);
  if (next === -1) return null;
  return (
    <nav aria-label="Your progress" className="mt-6">
      <ol className="flex items-center gap-1.5 rounded-full border border-ink/8 bg-white px-3 text-[0.95rem] sm:gap-3 sm:px-5 sm:text-base">
        {steps.map((step, i) => (
          <li key={step.label} className={`flex items-center gap-1.5 sm:gap-3 ${i > 0 ? 'flex-1' : ''}`}>
            {i > 0 && (
              <span
                className={`h-0.5 min-w-2 flex-1 rounded-full ${steps[i - 1].done ? 'bg-forest' : 'bg-ink/10'}`}
                aria-hidden="true"
              />
            )}
            <ProgressStep step={step} index={i} isNext={i === next} />
          </li>
        ))}
      </ol>
    </nav>
  );
}

function ProgressStep({ step, index, isNext }) {
  const dot = step.done ? (
    <span className="grid size-6 place-items-center rounded-full bg-forest text-white">
      <Check size={14} aria-hidden="true" />
    </span>
  ) : (
    <span
      className={`num grid size-6 place-items-center rounded-full text-sm ${isNext ? 'bg-mustard text-ink' : 'bg-ink/5 text-muted'}`}
      aria-hidden="true"
    >
      {index + 1}
    </span>
  );
  if (isNext) {
    return (
      <Link
        to={step.to}
        aria-current="step"
        className="fx-slide inline-flex min-h-11 items-center gap-1.5 whitespace-nowrap font-medium sm:gap-2 text-forest underline-offset-4 hover:underline"
      >
        {dot}
        {step.label}
        <span className="sr-only"> (next step)</span>
        <ArrowRight size={16} className="fx-arrow hidden sm:block" aria-hidden="true" />
      </Link>
    );
  }
  return (
    <span className={`inline-flex min-h-11 items-center gap-1.5 whitespace-nowrap sm:gap-2 ${step.done ? '' : 'text-muted'}`}>
      {dot}
      {step.label}
      <span className="sr-only">{step.done ? ' (done)' : ' (not started)'}</span>
    </span>
  );
}

/** Name in the greeting with a hand-painted brush stroke behind it (see .pm-brush in index.css). */
function BrushName({ children }) {
  return (
    <span className="pm-brush">
      <svg className="pm-brush__stroke" viewBox="0 0 200 40" preserveAspectRatio="none" aria-hidden="true" focusable="false">
        <path
          fill="#C9E4D0"
          d="M5 13.5c9-3.2 21-4.4 34-4.9 12-.5 22 .8 34-.2 15-1.3 29-2.6 44-2.1 14 .4 27-.9 41-.6 11 .2 21 1 33 2.9 2.4 1.6 1.2 3.4 2.6 5.2-1.5 1.6.6 3.4-.3 5.3 1.4 2-1 3.7.2 5.6.9 2.2-1.4 3.6-.6 5.4-11 2-24 1.3-36 2.1-13 .9-26 .3-39 1.2-14 1-27 .1-41 .9-12 .7-25 .3-37 1.1-11 .6-22 1.3-33 .3-2.1-1.8.4-3.6-1.1-5.4 1.5-1.9-.9-3.6.4-5.5-1.3-1.8 1-3.7-.4-5.6.8-1.8-.9-3.5.6-5.2Z"
        />
        <path fill="#C9E4D0" opacity="0.7" d="M14 7.6c22-2.2 47-1.3 70-2.2 6 .3 1.7 1.5-4 1.9-21 1.4-44 1.1-66 2.4-2.2-.6-2-1.4 0-2.1Z" />
        <path fill="#C9E4D0" opacity="0.6" d="M120 36.4c18-.9 36-.4 54-1.6 4 .4 3 1.4-1 1.9-17 1.2-35 .9-53 1.4-2.5-.5-2.4-1.3 0-1.7Z" />
      </svg>
      {children}
    </span>
  );
}

/** One status breakdown from the dashboard summary (real counts only), with a bar per status. */
function Breakdown({ title, counts = {}, order, empty, link, className = '' }) {
  const entries = [...order.filter((k) => counts[k]), ...Object.keys(counts).filter((k) => !order.includes(k) && counts[k])].map(
    (k) => [k, counts[k]],
  );
  const total = entries.reduce((sum, [, n]) => sum + n, 0);
  return (
    <Card padding="p-6" className={`flex flex-col ${className}`}>
      <h2 className="text-xl font-medium">{title}</h2>
      {entries.length === 0 ? (
        <p className="mt-2 text-muted">{empty}</p>
      ) : (
        <dl className="mt-4 space-y-3">
          {entries.map(([status, n]) => (
            <div key={status}>
              <div className="flex justify-between gap-3">
                <dt className="text-ink/80">{capitalise(status)}</dt>
                <dd className="num font-medium">{n}</dd>
              </div>
              <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-sage" aria-hidden="true">
                <div className="h-full rounded-full bg-forest" style={{ width: `${(n / total) * 100}%` }} />
              </div>
            </div>
          ))}
        </dl>
      )}
      {link && (
        <Link
          to={link.to}
          className="mt-auto inline-flex min-h-11 items-center gap-1.5 pt-3 text-forest underline-offset-4 hover:underline"
        >
          {link.label} <ArrowRight size={16} aria-hidden="true" />
        </Link>
      )}
    </Card>
  );
}
