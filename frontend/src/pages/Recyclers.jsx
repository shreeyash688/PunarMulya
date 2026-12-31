import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BadgeCheck, LocateFixed, Mail, MapPin, MapPinOff, Navigation, Phone, Star, X } from 'lucide-react';
import HandoverDialog from '../components/HandoverDialog';
import {
  Button,
  EmptyState,
  ErrorState,
  LoadingState,
  PageHeader,
  SampleBadge,
  SearchField,
  focusFirstError,
} from '../components/ui';
import { apiErrorMessage } from '../lib/api';
import { USE_MOCK } from '../lib/config';
import { listRecyclers, searchRecyclers } from '../lib/endpoints';
import { directionsUrl, geolocationErrorMessage, hasCoordinates } from '../lib/geo';
import { RECOMMEND_RADIUS_KM, aboutDistance, rankCityRecyclers, rankRecyclers } from '../lib/ranking';

// Leaflet is only downloaded when this page is opened.
const RecyclerMap = lazy(() => import('../components/RecyclerMap'));

export default function Recyclers() {
  const [cityInput, setCityInput] = useState('');
  const [cityError, setCityError] = useState('');
  const [activeCity, setActiveCity] = useState(''); // '' = all verified recyclers
  const [state, setState] = useState({ status: 'loading', recyclers: [] });
  const [selectedId, setSelectedId] = useState(null);
  // Bumped on every "show on map" so choosing the same recycler again flies back to it.
  const [focusNonce, setFocusNonce] = useState(0);
  const [hoveredId, setHoveredId] = useState(null);
  const showOnMap = useCallback((id) => {
    setSelectedId(id);
    setFocusNonce((n) => n + 1);
  }, []);
  // Only ever held in memory: never stored or sent to the server.
  const [location, setLocation] = useState(null);
  const [locating, setLocating] = useState(false);
  const [locationError, setLocationError] = useState('');
  const [handover, setHandover] = useState({ open: false, recycler: null, key: 0 });
  const [notice, setNotice] = useState('');
  const cityInputRef = useRef(null);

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

  // near: ranked by distance from the user. city: city matches, no distances. all: everything by name.
  const mode = activeCity ? 'city' : location ? 'near' : 'all';

  function handleSearch(event) {
    event.preventDefault();
    const city = cityInput.trim();
    if (!city) {
      setCityError('Enter a city, like Pune.');
      focusFirstError(event.currentTarget);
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
    // Coming back from a city search with a location already known: no need to ask again.
    if (location && activeCity) {
      clearSearch();
      return;
    }
    if (!navigator.geolocation) {
      setLocationError('This browser can’t share your location. Type your city below to find recyclers there.');
      cityInputRef.current?.focus();
      return;
    }
    setLocating(true);
    setLocationError('');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocation({ latitude: pos.coords.latitude, longitude: pos.coords.longitude });
        setLocating(false);
        clearSearch();
      },
      (err) => {
        setLocationError(
          err?.code === 1
            ? 'Location access was blocked, so distances can’t be shown. Type your city below to find recyclers there.'
            : geolocationErrorMessage(err),
        );
        setLocating(false);
        cityInputRef.current?.focus();
      },
      // "Update my location" always asks for a fresh position; the first request may reuse one up to a minute old.
      { enableHighAccuracy: false, timeout: 10000, maximumAge: location ? 0 : 60000 },
    );
  }

  const ranking = useMemo(
    () =>
      mode === 'near'
        ? rankRecyclers(state.recyclers, location)
        : mode === 'city'
          ? rankCityRecyclers(state.recyclers)
          : null,
    [mode, state.recyclers, location],
  );
  const recyclers = ranking ? ranking.ordered : state.recyclers;
  const recommended = ranking?.recommended ?? [];
  const others = ranking ? ranking.ordered.filter((r) => !r.rank) : recyclers;
  const onMap = recyclers.filter(hasCoordinates).length;

  // Zoom to the user and the recommended shops; if none is close, to the nearest few.
  const focusIds = useMemo(() => {
    if (mode !== 'near') return undefined;
    const ids = (recommended.length ? recommended : ranking.ordered.filter((r) => r.distance !== null).slice(0, 3)).map(
      (r) => r.id,
    );
    return ids;
  }, [mode, ranking, recommended]);

  const locateLabel = locating
    ? 'Finding you…'
    : mode === 'near'
      ? 'Update my location'
      : location
        ? 'Show recommended near me'
        : 'Use my location';

  const renderCard = (r) => (
    <RecyclerCard
      recycler={r}
      selected={r.id === selectedId}
      onShowOnMap={() => showOnMap(r.id)}
      onHover={setHoveredId}
      onHandover={() => setHandover((h) => ({ open: true, recycler: r, key: h.key + 1 }))}
    />
  );

  return (
    <>
      <PageHeader
        title="Find a recycler"
        description="Verified e-waste recyclers. Call or email before visiting to confirm what they accept."
      />

      {USE_MOCK && (
        <p className="mt-6 flex flex-wrap items-center gap-3 text-ink/80">
          <SampleBadge />
          These recyclers are placeholders for testing, not real businesses.
        </p>
      )}

      <div className="mt-10 flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
        <form onSubmit={handleSearch} noValidate role="search" className="w-full max-w-xl">
          <SearchField
            inputRef={cityInputRef}
            id="city-search"
            label="Search by city"
            autoComplete="address-level2"
            value={cityInput}
            onChange={(e) => {
              setCityInput(e.target.value);
              setCityError('');
            }}
            error={cityError}
            placeholder="e.g. Pune"
            action={<Button type="submit">Search</Button>}
          />
        </form>

        <div className="flex flex-col items-start gap-1 lg:items-end">
          <Button variant="secondary" onClick={locate} disabled={locating}>
            <LocateFixed size={18} aria-hidden="true" />
            {locateLabel}
          </Button>
          <p className="text-sm text-ink/80">Your location stays in this browser and is not sent to the server.</p>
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
        <div className="mt-10">
          <ErrorState title="Couldn’t load recyclers" message={state.error} onRetry={() => load(activeCity)} />
        </div>
      )}

      {state.status === 'ready' && recyclers.length === 0 && (
        <div className="mt-10">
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
          <div className="mt-10 flex flex-wrap items-center gap-x-4 gap-y-2">
            <p className="num">
              {recyclers.length} {recyclers.length === 1 ? 'recycler' : 'recyclers'}
              {mode === 'city' ? ` matching “${activeCity}”` : ''}
              {mode === 'near' ? ', nearest first' : ''} · {onMap} on the map
            </p>
            {activeCity && (
              <button type="button" onClick={clearSearch} className="inline-flex min-h-11 items-center gap-1 text-forest underline-offset-4 hover:underline">
                <X size={16} aria-hidden="true" /> Clear search
              </button>
            )}
          </div>
          {mode === 'near' && (
            <p className="mt-2 max-w-prose text-sm text-ink/80">
              Ranked by straight-line distance from you. Within each 10 km, recyclers that list a phone number or email
              come first.
            </p>
          )}

          <div className="mt-6 grid gap-8 lg:grid-cols-[1fr_1.1fr]">
            <div
              role="region"
              aria-label="Map of recyclers"
              className="isolate h-72 overflow-hidden rounded-3xl border border-ink/8 bg-sand sm:h-96 lg:sticky lg:top-6 lg:order-2 lg:h-[36rem]"
            >
              {onMap > 0 || location ? (
                <Suspense fallback={<div className="grid h-full place-items-center text-ink/80">Loading map…</div>}>
                  <RecyclerMap
                    recyclers={recyclers}
                    selectedId={selectedId}
                    onSelect={showOnMap}
                    focusNonce={focusNonce}
                    hoveredId={hoveredId}
                    userLocation={mode === 'near' ? location : null}
                    focusIds={focusIds}
                  />
                </Suspense>
              ) : (
                <div className="grid h-full place-items-center px-6 text-center text-ink/80">
                  None of these recyclers have a map location yet.
                </div>
              )}
            </div>

            <div className="min-w-0 space-y-8 lg:order-1">
              {recommended.length > 0 && (
                <section aria-labelledby="recommended-heading">
                  <h2 id="recommended-heading" className="text-2xl">
                    {mode === 'near' ? 'Recommended near you' : `Recommended in ${activeCity}`}
                  </h2>
                  <p className="mt-1 text-sm text-ink/80">
                    {mode === 'near'
                      ? `${recommended.length === 1 ? 'The closest verified recycler' : `The ${recommended.length} best-placed verified recyclers`} within ${RECOMMEND_RADIUS_KM} km.`
                      : 'Verified recyclers here that list contact details and a map location come first.'}
                  </p>
                  <ol className="fx-stagger mt-4 space-y-4">
                    {recommended.map((r) => (
                      <li key={r.id}>{renderCard(r)}</li>
                    ))}
                  </ol>
                </section>
              )}

              {mode === 'near' && recommended.length === 0 && (
                <div role="status" className="rounded-3xl border border-ink/8 bg-white p-6">
                  <h2 className="text-xl font-medium">No verified recyclers within {RECOMMEND_RADIUS_KM} km</h2>
                  <p className="mt-2 text-muted">
                    {ranking.nearest
                      ? `The nearest ones are listed below, starting with one ${aboutDistance(ranking.nearest.distance)}.`
                      : 'None of the verified recyclers has a map location yet, so distances can’t be worked out.'}
                  </p>
                </div>
              )}

              {others.length > 0 && (
                <section aria-labelledby="others-heading">
                  <h2 id="others-heading" className={mode === 'near' || recommended.length ? 'text-2xl' : 'sr-only'}>
                    {recommended.length ? 'More recyclers' : mode === 'near' ? 'Nearest recyclers' : 'Recyclers'}
                  </h2>
                  <ul className={`fx-stagger space-y-4 ${mode === 'near' || recommended.length ? 'mt-4' : ''}`}>
                    {others.map((r) => (
                      <li key={r.id}>{renderCard(r)}</li>
                    ))}
                  </ul>
                </section>
              )}
            </div>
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

function RecyclerCard({ recycler: r, selected, onShowOnMap, onHover, onHandover }) {
  const mapped = hasCoordinates(r);
  // Recommended: light yellow with a mustard border. Selected on the map: green border, background kept.
  const background = r.rank ? 'bg-mustard-tint' : 'bg-white';
  const border = selected ? 'border-forest ring-1 ring-forest' : r.rank ? 'border-mustard' : 'border-ink/8';
  return (
    // Clicking anywhere on a card with a map location flies the map to it (mouse
    // convenience; keyboard users have the "Show on map" button). Clicks on links
    // and buttons inside the card keep their own action.
    <article
      className={`fx-lift rounded-3xl border p-6 ${background} ${border} ${mapped ? 'cursor-pointer' : ''}`}
      onClick={(event) => {
        if (!mapped || event.target.closest('a, button, input, select, textarea, label')) return;
        if (window.getSelection()?.toString()) return; // the user was selecting text
        onShowOnMap();
      }}
      onMouseEnter={() => onHover(r.id)}
      onMouseLeave={() => onHover((id) => (id === r.id ? null : id))}
    >
      <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-2">
        <div className="flex min-w-0 items-start gap-3">
          {r.rank && (
            <span
              className="num grid size-8 shrink-0 place-items-center rounded-full bg-mustard font-bold text-ink"
              aria-hidden="true"
            >
              {r.rank}
            </span>
          )}
          <h3 className="min-w-0 break-words text-xl font-medium">
            {r.rank && <span className="sr-only">Recommended {r.rank}: </span>}
            {r.name}
          </h3>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {r.rank && (
            <span className="inline-flex items-center gap-1 rounded-full bg-mustard px-2.5 py-0.5 text-sm text-ink" aria-hidden="true">
              <Star size={13} aria-hidden="true" /> Recommended
            </span>
          )}
          {r.is_verified && (
            <span className="inline-flex items-center gap-1 rounded-full bg-sage px-3 py-0.5 text-sm text-forest">
              <BadgeCheck size={14} aria-hidden="true" /> Verified
            </span>
          )}
        </div>
      </div>
      <p className="mt-1 text-muted">
        {r.address}, {r.city}, {r.state}
        {r.pincode ? ` ${r.pincode}` : ''}
      </p>

      <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-1">
        {r.distance != null && (
          <span className="num inline-flex items-center gap-1.5">
            <MapPin size={16} className="text-muted" aria-hidden="true" /> {aboutDistance(r.distance)}
          </span>
        )}
        {r.contact_number && (
          <a href={`tel:${r.contact_number.replace(/\s+/g, '')}`} className="num inline-flex min-h-11 items-center gap-1.5 text-forest underline-offset-4 hover:underline">
            <Phone size={16} aria-hidden="true" /> {r.contact_number}
          </a>
        )}
        {r.email && (
          <a href={`mailto:${r.email}`} className="inline-flex min-h-11 min-w-0 items-center gap-1.5 break-all text-forest underline-offset-4 hover:underline">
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
              className="inline-flex min-h-11 items-center gap-1.5 rounded-full px-4 py-2 transition-colors duration-150 hover:bg-ink/5"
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
    </article>
  );
}
