import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Camera, Check, ChevronRight, History, IndianRupee, MapPin, Package, Recycle } from 'lucide-react';
import { useAuth } from '../auth/AuthProvider';
import LeavesBackdrop from '../components/LeavesBackdrop';
import ShopCard from '../components/ShopCard';
import { ButtonLink, Card, EmptyState, ErrorState, LinkCard, LoadingState, StatusTag, useDocumentTitle } from '../components/ui';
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
          <div className="space-y-8">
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
          <HowItWorks summary={summary} />
          </div>
          <div className="space-y-10">
            {quickActionList}
            <ShopCard />
          </div>
        </div>
      </>
    );
  }

  const scanOutcomes = (
    <Breakdown
      title="Scan outcomes"
      counts={summary.scan_summary}
      order={SCAN_STATUSES}
      empty="No scans yet."
      link={{ to: '/history', label: 'See scan history' }}
    />
  );
  const handoverStatus = (
    <Breakdown
      title="Handover status"
      counts={summary.recycling_summary}
      order={RECYCLING_STATUSES}
      empty="No handovers yet."
      link={{ to: '/recyclers', label: 'Find a recycler' }}
    />
  );
  // Three or more recent scans make the middle column tall: put both status cards on the left.
  const stackStatus = (recent?.length ?? 0) >= 3;

  return (
    <>
      {greeting}

      {/* Laptops: three columns that stack on their own, with "How it works" under the
          first two. With a long recent-scans list both status cards go under the value
          so the columns end at about the same height. Phones: one column, ordered below. */}
      <div className="mt-10 grid gap-10 lg:grid-cols-[1fr_1.4fr_1fr] lg:items-start lg:gap-8">
        <div className="contents lg:flex lg:flex-col lg:gap-8">
          <section aria-labelledby="value-heading" className="order-1 lg:order-none">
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
          <div className="order-4 lg:order-none">{scanOutcomes}</div>
          {stackStatus && <div className="order-5 lg:order-none">{handoverStatus}</div>}
        </div>

        <div className="contents lg:flex lg:flex-col lg:gap-8">
          <section aria-labelledby="recent-heading" className="order-2 lg:order-none">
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
          {!stackStatus && <div className="order-5 lg:order-none">{handoverStatus}</div>}
        </div>

        <div className="order-3 space-y-10 lg:order-none lg:col-start-3 lg:row-span-2 lg:row-start-1">
          {quickActionList}
          <ShopCard />
        </div>

        <div className="order-6 lg:order-none lg:col-span-2">
          <HowItWorks summary={summary} />
        </div>
      </div>
    </>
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
function Breakdown({ title, counts = {}, order, empty, link }) {
  const entries = [...order.filter((k) => counts[k]), ...Object.keys(counts).filter((k) => !order.includes(k) && counts[k])].map(
    (k) => [k, counts[k]],
  );
  const total = entries.reduce((sum, [, n]) => sum + n, 0);
  return (
    <Card padding="p-6" className="flex flex-col">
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

/**
 * The three steps of the app, each linking to its page. A step is marked done
 * only from the user's real dashboard summary.
 */
function HowItWorks({ summary }) {
  const steps = [
    {
      icon: Camera,
      title: 'Scan a device',
      text: 'Add a device and a photo of it.',
      to: '/scan',
      link: 'Start a scan',
      done: summary.total_scans > 0,
    },
    {
      icon: IndianRupee,
      title: 'See the estimated value',
      text: 'Check the parts found and an approximate material value.',
      to: '/history',
      link: 'View your scans',
      done: (summary.scan_summary?.completed ?? 0) > 0,
    },
    {
      icon: Recycle,
      title: 'Hand it to a verified recycler',
      text: 'Find a verified recycler and record the handover.',
      to: '/recyclers',
      link: 'Find a recycler',
      done: summary.total_recycling_records > 0,
    },
  ];
  return (
    <section aria-labelledby="how-heading" className="rounded-3xl border border-ink/8 bg-white p-6 sm:p-8">
      <h2 id="how-heading" className="text-2xl">
        How it works
      </h2>
      <ol className="mt-6 grid gap-6 md:grid-cols-3 md:gap-8">
        {steps.map(({ icon: Icon, title, text, to, link, done }, i) => (
          <li key={to} className="flex flex-col">
            <div className="flex items-center gap-3">
              <span className="grid size-11 shrink-0 place-items-center rounded-full bg-sage text-forest">
                <Icon size={20} aria-hidden="true" />
              </span>
              <span className="num text-sm text-muted">Step {i + 1}</span>
              {done && (
                <span className="ml-auto inline-flex items-center gap-1 rounded-full bg-sage px-2.5 py-0.5 text-sm text-forest">
                  <Check size={14} aria-hidden="true" /> Done
                </span>
              )}
            </div>
            <h3 className="mt-3 text-lg font-medium">{title}</h3>
            <p className="mt-1 text-muted">{text}</p>
            <Link
              to={to}
              className="mt-auto inline-flex min-h-11 items-center gap-1.5 pt-2 text-forest underline-offset-4 hover:underline"
            >
              {link} <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </li>
        ))}
      </ol>
    </section>
  );
}
