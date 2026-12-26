import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Camera, ChevronRight, History, MapPin, Package } from 'lucide-react';
import { useAuth } from '../auth/AuthProvider';
import { ButtonLink, Card, EmptyState, ErrorState, LoadingState, StatusTag } from '../components/ui';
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

  const greeting = (
    <div className="flex flex-wrap items-center justify-between gap-4 border-b border-ink/10 pb-6">
      <h1 className="text-4xl">{firstName ? `Hi, ${firstName}` : 'Welcome'}</h1>
      <ButtonLink to="/scan" className="px-6 py-3 text-lg">
        <Camera size={20} aria-hidden="true" /> Scan a device
      </ButtonLink>
    </div>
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
        <div className="mt-8">
          <ErrorState title="Couldn’t load your dashboard" message={state.error} onRetry={load} />
        </div>
      </>
    );
  }

  const { summary, recent, deviceNames } = state;
  const isNew = summary.total_devices === 0 && summary.total_scans === 0;

  return (
    <>
      {greeting}

      {isNew && (
        <div className="mt-8">
          <EmptyState
            title="Start with your first scan"
            message="Add a device and a photo. You’ll see the parts we can identify and an approximate value for their recoverable materials."
            action={
              <ButtonLink to="/scan">
                <Camera size={18} aria-hidden="true" /> Scan a device
              </ButtonLink>
            }
          />
        </div>
      )}

      <div className="mt-8 grid gap-10 lg:grid-cols-[1fr_1.4fr_1fr] lg:gap-8">
        <section aria-labelledby="value-heading">
          <h2 id="value-heading" className="sr-only">
            Estimated material value
          </h2>
          <p className="num break-words text-6xl leading-none tracking-tight sm:text-7xl">
            ≈ {rupees(summary.total_material_value)}
          </p>
          <p className="mt-3 text-muted">
            Approximate recoverable material value across all your completed scans. It is an estimate, not a selling price.
          </p>

          <dl className="mt-6 grid grid-cols-3 gap-2 rounded-3xl bg-mustard p-5">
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
              <Link to="/history" className="text-forest underline-offset-4 hover:underline">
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
            <ul className="space-y-3">
              {recent.map((s) => (
                <li key={s.id}>
                  <Link to={`/scans/${s.id}`} className="block rounded-3xl hover:ring-2 hover:ring-ink/10">
                    <Card>
                      <div className="flex items-start justify-between gap-3">
                        <h3 className="min-w-0 break-words text-xl font-medium">
                          {deviceNames[s.device_id] ?? 'Device'}
                        </h3>
                        <StatusTag status={s.scan_status} />
                      </div>
                      <div className="mt-3 flex flex-wrap items-end justify-between gap-3 border-t border-ink/10 pt-3">
                        <p className="min-w-0 text-muted">
                          {partsSummary(s)}
                          <br />
                          <span className="num">{formatDate(s.scanned_at)}</span>
                        </p>
                        <p className="num text-2xl">
                          {s.scan_status !== 'completed'
                            ? ''
                            : totals[s.id] === undefined
                              ? '…'
                              : `≈ ${rupees(totals[s.id])}`}
                        </p>
                      </div>
                    </Card>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section aria-labelledby="actions-heading" className="space-y-8">
          <div>
            <h2 id="actions-heading" className="mb-4 text-2xl">
              Quick actions
            </h2>
            <ul className="divide-y divide-ink/10">
              {quickActions.map(({ to, icon: Icon, label }) => (
                <li key={to}>
                  <Link to={to} className="flex w-full items-center gap-3 py-4 text-lg hover:text-forest">
                    <Icon size={18} aria-hidden="true" />
                    <span className="flex-1">{label}</span>
                    <ChevronRight size={18} aria-hidden="true" />
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {!isNew && (
            <div className="grid grid-cols-2 gap-6 lg:grid-cols-1">
              <Breakdown title="Scan outcomes" counts={summary.scan_summary} order={SCAN_STATUSES} />
              <Breakdown title="Handover status" counts={summary.recycling_summary} order={RECYCLING_STATUSES} empty="No handovers yet" />
            </div>
          )}
        </section>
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
      <h3 className="text-lg font-medium">{title}</h3>
      {entries.length === 0 ? (
        <p className="mt-1 text-muted">{empty}</p>
      ) : (
        <dl className="mt-2 space-y-1">
          {entries.map(([status, n]) => (
            <div key={status} className="flex justify-between gap-3">
              <dt className="text-muted">{capitalise(status)}</dt>
              <dd className="num">{n}</dd>
            </div>
          ))}
        </dl>
      )}
    </div>
  );
}
