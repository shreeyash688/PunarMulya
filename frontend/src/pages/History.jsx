import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ChevronRight, ExternalLink, Search } from 'lucide-react';
import {
  Button,
  ButtonLink,
  Card,
  EmptyState,
  ErrorState,
  LoadingState,
  PageHeader,
  SelectField,
  StatusTag,
} from '../components/ui';
import { apiErrorMessage } from '../lib/api';
import { listDeviceRecyclingRecords, listDevices, listRecyclers, listScans } from '../lib/endpoints';
import { capitalise, formatDate, rupees } from '../lib/format';
import { fetchScanTotals } from '../lib/inventory';
import { SCAN_STATUSES, partsSummary } from '../lib/scans';

const TABS = [
  { id: 'scans', label: 'Scans' },
  { id: 'handovers', label: 'Handovers' },
];
const PAGE_SIZE = 10;

export default function History() {
  const [params, setParams] = useSearchParams();
  const tab = params.get('tab') === 'handovers' ? 'handovers' : 'scans';
  const tabRefs = useRef({});

  function selectTab(id, focus = false) {
    setParams(id === 'scans' ? {} : { tab: id }, { replace: true });
    if (focus) tabRefs.current[id]?.focus();
  }

  function onTabKeyDown(event) {
    const index = TABS.findIndex((t) => t.id === tab);
    let next = null;
    if (event.key === 'ArrowRight') next = TABS[(index + 1) % TABS.length];
    if (event.key === 'ArrowLeft') next = TABS[(index - 1 + TABS.length) % TABS.length];
    if (event.key === 'Home') next = TABS[0];
    if (event.key === 'End') next = TABS[TABS.length - 1];
    if (next) {
      event.preventDefault();
      selectTab(next.id, true);
    }
  }

  return (
    <>
      <PageHeader title="History" description="Every scan you have run and every handover you have recorded." />

      <div role="tablist" aria-label="History" className="mt-8 inline-flex rounded-full bg-white p-1" onKeyDown={onTabKeyDown}>
        {TABS.map((t) => (
          <button
            key={t.id}
            ref={(el) => {
              tabRefs.current[t.id] = el;
            }}
            type="button"
            role="tab"
            id={`tab-${t.id}`}
            aria-selected={tab === t.id}
            aria-controls={`panel-${t.id}`}
            tabIndex={tab === t.id ? 0 : -1}
            onClick={() => selectTab(t.id)}
            className={`rounded-full px-5 py-2 ${tab === t.id ? 'bg-ink text-white' : 'text-muted hover:text-ink'}`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`} className="mt-6">
        {tab === 'scans' ? <ScanHistory /> : <HandoverHistory />}
      </div>
    </>
  );
}

function ScanHistory() {
  const [state, setState] = useState({ status: 'loading' });
  const [totals, setTotals] = useState({});
  const [statusFilter, setStatusFilter] = useState('');
  const [query, setQuery] = useState('');
  const [visible, setVisible] = useState(PAGE_SIZE);
  const requested = useRef(new Set());

  const load = useCallback(async () => {
    setState({ status: 'loading' });
    const [scans, devices] = await Promise.allSettled([listScans(), listDevices()]);
    if (scans.status === 'rejected') {
      setState({ status: 'error', error: apiErrorMessage(scans.reason, 'Could not load your scans.') });
      return;
    }
    const deviceNames = Object.fromEntries(
      (devices.status === 'fulfilled' ? devices.value : []).map((d) => [d.id, d.device_name]),
    );
    requested.current = new Set();
    setTotals({});
    setState({ status: 'ready', scans: scans.value, deviceNames });
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const filtered = useMemo(() => {
    if (state.status !== 'ready') return [];
    const q = query.trim().toLowerCase();
    return state.scans.filter(
      (s) =>
        (!statusFilter || s.scan_status === statusFilter) &&
        (!q || (state.deviceNames[s.device_id] ?? '').toLowerCase().includes(q)),
    );
  }, [state, statusFilter, query]);

  const shown = filtered.slice(0, visible);

  // Values only for completed scans on screen (one request each; there is no bulk endpoint).
  useEffect(() => {
    const ids = shown.filter((s) => s.scan_status === 'completed' && !requested.current.has(s.id)).map((s) => s.id);
    if (ids.length === 0) return;
    ids.forEach((id) => requested.current.add(id));
    fetchScanTotals(ids).then((found) => setTotals((t) => ({ ...t, ...found })));
  }, [shown]);

  if (state.status === 'loading') return <LoadingState label="Loading your scans" />;
  if (state.status === 'error') return <ErrorState title="Couldn’t load your scans" message={state.error} onRetry={load} />;

  if (state.scans.length === 0) {
    return (
      <EmptyState
        title="No scans yet"
        message="Your scans will be listed here after you analyse a device photo."
        action={<ButtonLink to="/scan">Scan a device</ButtonLink>}
      />
    );
  }

  return (
    <>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <div className="flex-1 sm:max-w-sm">
          <label htmlFor="history-search" className="block font-medium">
            Device
          </label>
          <div className="relative mt-1.5">
            <Search size={18} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-muted" aria-hidden="true" />
            <input
              id="history-search"
              type="search"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setVisible(PAGE_SIZE);
              }}
              placeholder="Search by device name"
              className="block w-full rounded-2xl border border-ink/20 bg-white py-2.5 pl-11 pr-4 focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-forest"
            />
          </div>
        </div>
        <SelectField
          id="history-status"
          label="Status"
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setVisible(PAGE_SIZE);
          }}
          options={SCAN_STATUSES.map((s) => ({ value: s, label: capitalise(s) }))}
          placeholder="All statuses"
          className="sm:w-52"
        />
      </div>

      {filtered.length === 0 ? (
        <div className="mt-6">
          <EmptyState
            title="No matching scans"
            message="Try another device name or status."
            action={
              <Button
                variant="secondary"
                onClick={() => {
                  setQuery('');
                  setStatusFilter('');
                }}
              >
                Clear filters
              </Button>
            }
          />
        </div>
      ) : (
        <>
          <ul className="mt-6 divide-y divide-ink/10 rounded-3xl bg-white">
            {shown.map((s) => (
              <li key={s.id}>
                <Link
                  to={`/scans/${s.id}`}
                  className="flex items-center gap-4 rounded-3xl px-5 py-4 hover:bg-ivory/60 sm:px-6"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                      <span className="break-words text-lg font-medium">{state.deviceNames[s.device_id] ?? 'Device'}</span>
                      <StatusTag status={s.scan_status} />
                    </div>
                    <p className="mt-0.5 text-muted">
                      <span className="num">{formatDate(s.scanned_at, { long: true })}</span> · {partsSummary(s)}
                    </p>
                  </div>
                  <p className="num shrink-0 text-right text-lg">
                    {s.scan_status === 'completed' ? (totals[s.id] === undefined ? '…' : `≈ ${rupees(totals[s.id])}`) : ''}
                  </p>
                  <ChevronRight size={18} className="shrink-0 text-muted" aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <p className="num text-sm text-muted">
              Showing {shown.length} of {filtered.length} scans. Values are approximate estimates.
            </p>
            {shown.length < filtered.length && (
              <Button variant="secondary" onClick={() => setVisible((v) => v + PAGE_SIZE)}>
                Show more
              </Button>
            )}
          </div>
        </>
      )}
    </>
  );
}

function HandoverHistory() {
  const [state, setState] = useState({ status: 'loading' });

  const load = useCallback(async () => {
    setState({ status: 'loading' });
    let devices;
    try {
      devices = await listDevices();
    } catch (error) {
      setState({ status: 'error', error: apiErrorMessage(error, 'Could not load your handovers.') });
      return;
    }
    // No "all my records" endpoint, so ask per device.
    const [recordResults, recyclers] = await Promise.all([
      Promise.allSettled(devices.map((d) => listDeviceRecyclingRecords(d.id))),
      listRecyclers().catch(() => []),
    ]);
    const deviceNames = Object.fromEntries(devices.map((d) => [d.id, d.device_name]));
    const recyclerById = Object.fromEntries(recyclers.map((r) => [r.id, r]));
    const records = recordResults
      .filter((r) => r.status === 'fulfilled')
      .flatMap((r) => r.value)
      .sort((a, b) => (a.created_at < b.created_at ? 1 : -1));
    const failed = recordResults.filter((r) => r.status === 'rejected').length;
    if (failed && failed === recordResults.length) {
      setState({ status: 'error', error: apiErrorMessage(recordResults[0].reason, 'Could not load your handovers.') });
      return;
    }
    setState({ status: 'ready', records, deviceNames, recyclerById, partial: failed > 0 });
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  if (state.status === 'loading') return <LoadingState label="Loading your handovers" />;
  if (state.status === 'error') return <ErrorState title="Couldn’t load your handovers" message={state.error} onRetry={load} />;

  if (state.records.length === 0) {
    return (
      <EmptyState
        title="No handovers recorded"
        message="When you give a device to a verified recycler, record it from the recycler’s card to keep track of it here."
        action={<ButtonLink to="/recyclers">Find a recycler</ButtonLink>}
      />
    );
  }

  return (
    <>
      <p className="max-w-prose text-muted">
        Status is updated by the recycler or an administrator. It stays Pending until they confirm the next step.
      </p>
      {state.partial && (
        <p className="mt-2 text-sm text-clay">Some devices’ handovers couldn’t be loaded, so this list may be incomplete.</p>
      )}
      <ul className="mt-6 grid gap-4 md:grid-cols-2">
        {state.records.map((r) => {
          const recycler = state.recyclerById[r.recycler_id];
          return (
            <li key={r.id}>
              <Card as="article" className="h-full">
                <div className="flex items-start justify-between gap-3">
                  <h2 className="min-w-0 break-words text-xl font-medium">{state.deviceNames[r.device_id] ?? 'Device'}</h2>
                  <StatusTag status={r.recycling_status} />
                </div>
                <p className="mt-1 text-muted">
                  To {recycler ? `${recycler.name}, ${recycler.city}` : 'a recycler that is no longer listed'}
                </p>
                <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2 border-t border-ink/10 pt-4 text-sm">
                  <div>
                    <dt className="text-muted">Handed over</dt>
                    <dd className="num">{r.handover_date ? formatDate(r.handover_date, { long: true }) : 'Date not given'}</dd>
                  </div>
                  <div>
                    <dt className="text-muted">Recorded</dt>
                    <dd className="num">{formatDate(r.created_at, { long: true })}</dd>
                  </div>
                  {r.notes && (
                    <div className="col-span-2">
                      <dt className="text-muted">Notes</dt>
                      <dd className="whitespace-pre-line break-words">{r.notes}</dd>
                    </div>
                  )}
                </dl>
                {r.certificate_url?.startsWith('https://') && (
                  <a
                    href={r.certificate_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-4 inline-flex items-center gap-1.5 text-forest underline underline-offset-4"
                  >
                    View recycling certificate <ExternalLink size={14} aria-hidden="true" />
                    <span className="sr-only"> (opens in a new tab)</span>
                  </a>
                )}
              </Card>
            </li>
          );
        })}
      </ul>
    </>
  );
}
