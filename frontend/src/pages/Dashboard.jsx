import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Camera, ChevronRight, History, MapPin, Package } from 'lucide-react';
import { useAuth } from '../auth/AuthProvider';
import LeavesBackdrop from '../components/LeavesBackdrop';
import ShopCard from '../components/ShopCard';
import { ButtonLink, EmptyState, ErrorState, LinkCard, LoadingState, StatusTag, useDocumentTitle } from '../components/ui';
import { apiErrorMessage } from '../lib/api';
import { getDashboardSummary, listDevices, listScans } from '../lib/endpoints';
import { capitalise, formatDate, rupees } from '../lib/format';
import { fetchScanTotals } from '../lib/inventory';
import { RECYCLING_STATUSES, SCAN_STATUSES, partsSummary } from '../lib/scans';

const RECENT_COUNT = 4;

const quickActions = [
  { to: '/inventory', icon: Package, label: 'View your inventory' },
  { to: '/recyclers', icon: MapPin, label: 'Find a verified recycler' },
  { to: '/history', icon: History, label: 'See scan and handover history' },
];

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
          {firstName ? `Hi, ${firstName}` : 'Welcome'}
        </h1>
        <ButtonLink to="/scan" className="px-6 py-3 text-lg">
          <Camera size={20} aria-hidden="true" /> Scan a device
        </ButtonLink>
      </div>
    </>
  );

  if (state.status === 'loading') {
    return (
      <>
        {greeting}
        <LoadingState label="Loading your dashboard" />
      </>
    );
  }

  if (state.status === 'error') {
    return (
      <>
        {greeting}
        <div className="mt-10">
          <ErrorState title="Couldn’t load your dashboard" message={state.error} onRetry={load} />
        </div>
      </>
    );
  }

  const { summary, recent, deviceNames } = state;
  const isNew = summary.total_devices === 0 && summary.total_scans === 0;

  const quickActionList = (
    <section aria-labelledby="actions-heading">
      <h2 id="actions-heading" className="mb-4 text-2xl">
        Quick actions
      </h2>
      <ul className="divide-y divide-ink/10">
        {quickActions.map(({ to, icon: Icon, label }) => (
          <li key={to}>
            <Link
              to={to}
              className="fx-slide -mx-3 flex min-h-11 items-center gap-3 px-3 py-4 text-lg transition-colors duration-150 hover:text-forest"
            >
              <Icon size={18} aria-hidden="true" />
              <span className="flex-1">{label}</span>
              <ChevronRight size={18} className="fx-arrow" aria-hidden="true" />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );

  // A brand-new account has nothing to total yet, so show the first step instead of a row of zeros.
  if (isNew) {
    return (
      <>
        {greeting}
        <div className="mt-10 grid gap-10 lg:grid-cols-[2fr_1fr] lg:items-start lg:gap-8">
          <EmptyState
            lively
            icon={Camera}
            title="Start with your first scan"
            message="Add a device and a photo. You’ll see the parts we can identify and an approximate value for their recoverable materials."
            action={
              <ButtonLink to="/scan">
                <Camera size={18} aria-hidden="true" /> Scan a device
              </ButtonLink>
            }
          />
          <div className="space-y-10">
            {quickActionList}
            <ShopCard />
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      {greeting}

      <div className="mt-10 grid gap-10 lg:grid-cols-[1fr_1.4fr_1fr] lg:gap-8">
        <section aria-labelledby="value-heading">
          <h2 id="value-heading" className="sr-only">
            Estimated material value
          </h2>
          <p className="num text-[2.75rem] leading-none tracking-tight sm:text-6xl lg:text-[2.75rem] xl:text-5xl">
            ≈ <span className="whitespace-nowrap">{rupees(summary.total_material_value)}</span>
          </p>
          <p className="mt-4 text-ink/80">
            Approximate recoverable material value across all your completed scans. It is an estimate, not a selling price.
          </p>

          <dl className="mt-8 grid grid-cols-3 gap-2 rounded-3xl bg-mustard p-6">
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
        </section>

        <section aria-labelledby="recent-heading">
          <div className="mb-4 flex items-baseline justify-between gap-3">
            <h2 id="recent-heading" className="text-2xl">
              Recent scans
            </h2>
            {recent?.length > 0 && (
              <Link to="/history" className="inline-flex min-h-11 items-center text-forest underline-offset-4 hover:underline">
                View all
              </Link>
            )}
          </div>

          {recent === null ? (
            <ErrorState title="Recent scans unavailable" message="Your scans couldn’t be loaded." onRetry={load} />
          ) : recent.length === 0 ? (
            <EmptyState
              title="No scans yet"
              message="Scan a device to see its detected parts and estimated value here."
              action={<ButtonLink to="/scan">Scan a device</ButtonLink>}
            />
          ) : (
            <ul className="fx-stagger space-y-4">
              {recent.map((s) => (
                <li key={s.id}>
                  <LinkCard to={`/scans/${s.id}`} padding="p-6">
                    <div className="flex items-start justify-between gap-3">
                      <h3 className="min-w-0 break-words text-xl font-medium">{deviceNames[s.device_id] ?? 'Device'}</h3>
                      <StatusTag status={s.scan_status} />
                    </div>
                    <div className="mt-4 flex flex-wrap items-end justify-between gap-3 border-t border-ink/10 pt-4">
                      <p className="min-w-0 text-sm text-muted">
                        {partsSummary(s)}
                        <br />
                        <span className="num">{formatDate(s.scanned_at)}</span>
                      </p>
                      <p className="num whitespace-nowrap text-2xl">
                        {s.scan_status !== 'completed'
                          ? ''
                          : totals[s.id] === undefined
                            ? '…'
                            : `≈ ${rupees(totals[s.id])}`}
                      </p>
                    </div>
                  </LinkCard>
                </li>
              ))}
            </ul>
          )}
        </section>

        <div className="space-y-10">
          {quickActionList}
          <ShopCard />
          <div className="grid grid-cols-2 gap-6 lg:grid-cols-1">
            <Breakdown title="Scan outcomes" counts={summary.scan_summary} order={SCAN_STATUSES} />
            <Breakdown title="Handover status" counts={summary.recycling_summary} order={RECYCLING_STATUSES} empty="No handovers yet" />
          </div>
        </div>
      </div>
    </>
  );
}

function Breakdown({ title, counts = {}, order, empty = 'Nothing yet' }) {
  const entries = [...order.filter((k) => counts[k]), ...Object.keys(counts).filter((k) => !order.includes(k))].map((k) => [
    k,
    counts[k],
  ]);
  return (
    <div>
      <h3 className="text-xl font-medium">{title}</h3>
      {entries.length === 0 ? (
        <p className="mt-1 text-ink/80">{empty}</p>
      ) : (
        <dl className="mt-2 space-y-1">
          {entries.map(([status, n]) => (
            <div key={status} className="flex justify-between gap-3">
              <dt className="text-ink/80">{capitalise(status)}</dt>
              <dd className="num">{n}</dd>
            </div>
          ))}
        </dl>
      )}
    </div>
  );
}
