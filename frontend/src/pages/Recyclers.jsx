import { Suspense, lazy, useCallback, useEffect, useMemo, useState } from 'react';
import { BadgeCheck, LocateFixed, Mail, MapPin, MapPinOff, Navigation, Phone, Search, X } from 'lucide-react';
import HandoverDialog from '../components/HandoverDialog';
import {
  Button,
  Card,
  EmptyState,
  ErrorState,
  LoadingState,
  PageHeader,
  SampleBadge,
} from '../components/ui';
import { apiErrorMessage } from '../lib/api';
import { USE_MOCK } from '../lib/config';
import { listRecyclers, searchRecyclers } from '../lib/endpoints';
import { directionsUrl, distanceKm, formatDistance, geolocationErrorMessage, hasCoordinates } from '../lib/geo';

// Leaflet is only downloaded when this page is opened.
const RecyclerMap = lazy(() => import('../components/RecyclerMap'));

export default function Recyclers() {
  const [cityInput, setCityInput] = useState('');
  const [cityError, setCityError] = useState('');
  const [activeCity, setActiveCity] = useState(''); // '' = all verified recyclers
  const [state, setState] = useState({ status: 'loading', recyclers: [] });
  const [selectedId, setSelectedId] = useState(null);
  const [location, setLocation] = useState(null);
  const [locating, setLocating] = useState(false);
  const [locationError, setLocationError] = useState('');
  const [handover, setHandover] = useState({ open: false, recycler: null, key: 0 });
  const [notice, setNotice] = useState('');

  const load = useCallback(async (city) => {
    setState((s) => ({ ...s, status: 'loading' }));
    setSelectedId(null);
    try {
      const recyclers = city ? await searchRecyclers(city) : await listRecyclers();
      setState({ status: 'ready', recyclers });
    } catch (error) {
      setState({ status: 'error', recyclers: [], error: apiErrorMessage(error, 'Could not load recyclers.') });
    }
  }, []);

  useEffect(() => {
    load(activeCity);
  }, [activeCity, load]);

  useEffect(() => {
    if (!notice) return undefined;
    const t = setTimeout(() => setNotice(''), 6000);
    return () => clearTimeout(t);
  }, [notice]);

  function handleSearch(event) {
    event.preventDefault();
    const city = cityInput.trim();
    if (!city) {
      setCityError('Enter a city, like Pune.');
      return;
    }
    setCityError('');
    if (city === activeCity) load(city);
    else setActiveCity(city);
  }

  function clearSearch() {
    setCityInput('');
    setCityError('');
    setActiveCity('');
  }

  function locate() {
    if (!navigator.geolocation) {
      setLocationError('This browser can’t share your location. Search by city instead.');
      return;
    }
    setLocating(true);
    setLocationError('');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocation({ latitude: pos.coords.latitude, longitude: pos.coords.longitude });
        setLocating(false);
      },
      (err) => {
        setLocationError(geolocationErrorMessage(err));
        setLocating(false);
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 },
    );
  }

  // With a location, nearest first; recyclers without coordinates go last.
  const recyclers = useMemo(() => {
    const list = state.recyclers.map((r) => ({
      ...r,
      distance: location && hasCoordinates(r) ? distanceKm(location, r) : null,
    }));
    if (location) list.sort((a, b) => (a.distance ?? Infinity) - (b.distance ?? Infinity));
    return list;
  }, [state.recyclers, location]);

  const onMap = recyclers.filter(hasCoordinates).length;

  return (
    <>
      <PageHeader
        title="Find a recycler"
        description="Verified e-waste recyclers. Call or email before visiting to confirm what they accept."
      />

      {USE_MOCK && (
        <p className="mt-6 flex flex-wrap items-center gap-3 text-muted">
          <SampleBadge />
          These recyclers are placeholders for testing, not real businesses.
        </p>
      )}

      <div className="mt-8 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <form onSubmit={handleSearch} noValidate role="search" className="flex w-full max-w-xl flex-col gap-2">
          <label htmlFor="city-search" className="font-medium">
            Search by city
          </label>
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Search size={18} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-muted" aria-hidden="true" />
              <input
                id="city-search"
                type="search"
                autoComplete="address-level2"
                value={cityInput}
                onChange={(e) => {
                  setCityInput(e.target.value);
                  setCityError('');
                }}
                aria-invalid={cityError ? true : undefined}
                aria-describedby={cityError ? 'city-search-error' : undefined}
                placeholder="e.g. Pune"
                className={`block w-full rounded-2xl border bg-white py-2.5 pl-11 pr-4 focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-forest ${
                  cityError ? 'border-clay' : 'border-ink/20'
                }`}
              />
            </div>
            <Button type="submit">Search</Button>
          </div>
          {cityError && (
            <p id="city-search-error" className="text-sm text-clay">
              {cityError}
            </p>
          )}
        </form>

        <div className="flex flex-col items-start gap-1 lg:items-end">
          <Button variant="secondary" onClick={locate} disabled={locating}>
            <LocateFixed size={18} aria-hidden="true" />
            {locating ? 'Finding you…' : location ? 'Update my location' : 'Sort by distance from me'}
          </Button>
          <p className="text-sm text-muted">Your location stays in this browser and is not sent to the server.</p>
        </div>
      </div>
      {locationError && (
        <p role="alert" className="mt-3 text-sm text-clay">
          {locationError}
        </p>
      )}

      <p aria-live="polite" className="sr-only">
        {notice}
      </p>
      {notice && (
        <p className="mt-6 rounded-2xl bg-sage px-4 py-3 text-forest" aria-hidden="true">
          {notice}
        </p>
      )}

      {state.status === 'loading' && <LoadingState label="Loading recyclers" />}

      {state.status === 'error' && (
        <div className="mt-8">
          <ErrorState title="Couldn’t load recyclers" message={state.error} onRetry={() => load(activeCity)} />
        </div>
      )}

      {state.status === 'ready' && recyclers.length === 0 && (
        <div className="mt-8">
          {activeCity ? (
            <EmptyState
              title={`No verified recyclers in “${activeCity}”`}
              message="Check the spelling, try a nearby city, or see all verified recyclers."
              action={
                <Button variant="secondary" onClick={clearSearch}>
                  Show all recyclers
                </Button>
              }
            />
          ) : (
            <EmptyState title="No verified recyclers yet" message="Recyclers appear here once they have been verified." />
          )}
        </div>
      )}

      {state.status === 'ready' && recyclers.length > 0 && (
        <>
          <div className="mt-8 flex flex-wrap items-center gap-x-4 gap-y-2">
            <p className="num">
              {recyclers.length} {recyclers.length === 1 ? 'recycler' : 'recyclers'}
              {activeCity ? ` matching “${activeCity}”` : ''} · {onMap} on the map
            </p>
            {activeCity && (
              <button type="button" onClick={clearSearch} className="inline-flex items-center gap-1 text-forest underline-offset-4 hover:underline">
                <X size={16} aria-hidden="true" /> Clear search
              </button>
            )}
          </div>

          <div className="mt-4 grid gap-6 lg:grid-cols-[1fr_1.1fr]">
            <div className="isolate h-72 overflow-hidden rounded-3xl bg-sand sm:h-96 lg:sticky lg:top-6 lg:order-2 lg:h-[36rem]">
              {onMap > 0 || location ? (
                <Suspense fallback={<div className="grid h-full place-items-center text-muted">Loading map…</div>}>
                  <RecyclerMap
                    recyclers={recyclers}
                    selectedId={selectedId}
                    onSelect={setSelectedId}
                    userLocation={location}
                  />
                </Suspense>
              ) : (
                <div className="grid h-full place-items-center px-6 text-center text-muted">
                  None of these recyclers have a map location yet.
                </div>
              )}
            </div>

            <ul className="space-y-3 lg:order-1">
              {recyclers.map((r) => (
                <li key={r.id}>
                  <RecyclerCard
                    recycler={r}
                    selected={r.id === selectedId}
                    onShowOnMap={() => setSelectedId(r.id)}
                    onHandover={() => setHandover((h) => ({ open: true, recycler: r, key: h.key + 1 }))}
                  />
                </li>
              ))}
            </ul>
          </div>
        </>
      )}

      <HandoverDialog
        key={handover.key}
        open={handover.open}
        recycler={handover.recycler}
        onClose={() => setHandover((h) => ({ ...h, open: false }))}
        onCreated={(record, device) => {
          setHandover((h) => ({ ...h, open: false }));
          setNotice(`Handover of ${device?.device_name ?? 'your device'} recorded. Its status is Pending until the recycler updates it.`);
        }}
      />
    </>
  );
}

function RecyclerCard({ recycler: r, selected, onShowOnMap, onHandover }) {
  const mapped = hasCoordinates(r);
  return (
    <Card as="article" className={selected ? 'ring-2 ring-forest' : ''}>
      <div className="flex items-start justify-between gap-3">
        <h2 className="min-w-0 break-words text-xl font-medium">{r.name}</h2>
        {r.is_verified && (
          <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-sage px-3 py-0.5 text-sm text-forest">
            <BadgeCheck size={14} aria-hidden="true" /> Verified
          </span>
        )}
      </div>
      <p className="mt-1 text-muted">
        {r.address}, {r.city}, {r.state}
        {r.pincode ? ` ${r.pincode}` : ''}
      </p>

      <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1">
        {r.distance != null && (
          <span className="num inline-flex items-center gap-1.5">
            <MapPin size={16} className="text-muted" aria-hidden="true" /> {formatDistance(r.distance)} away
          </span>
        )}
        {r.contact_number && (
          <a href={`tel:${r.contact_number.replace(/\s+/g, '')}`} className="num inline-flex items-center gap-1.5 text-forest underline-offset-4 hover:underline">
            <Phone size={16} aria-hidden="true" /> {r.contact_number}
          </a>
        )}
        {r.email && (
          <a href={`mailto:${r.email}`} className="inline-flex min-w-0 items-center gap-1.5 break-all text-forest underline-offset-4 hover:underline">
            <Mail size={16} className="shrink-0" aria-hidden="true" /> {r.email}
          </a>
        )}
        {!r.contact_number && !r.email && <span className="text-muted">No contact details listed</span>}
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-ink/10 pt-4">
        {mapped ? (
          <>
            <Button variant="secondary" className="px-4 py-2" onClick={onShowOnMap} aria-pressed={selected}>
              <MapPin size={16} aria-hidden="true" /> Show on map
            </Button>
            <a
              href={directionsUrl(r)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full px-4 py-2 hover:bg-ink/5"
            >
              <Navigation size={16} aria-hidden="true" /> Directions
              <span className="sr-only"> (opens OpenStreetMap in a new tab)</span>
            </a>
          </>
        ) : (
          <span className="inline-flex items-center gap-1.5 px-1 text-sm text-muted">
            <MapPinOff size={16} aria-hidden="true" /> Location not on map
          </span>
        )}
        <Button variant="ghost" className="ml-auto px-4 py-2" onClick={onHandover}>
          Record a handover
        </Button>
      </div>
    </Card>
  );
}
