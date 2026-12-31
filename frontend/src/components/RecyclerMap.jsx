import { useEffect, useMemo, useRef } from 'react';
import { CircleMarker, MapContainer, Marker, Popup, TileLayer, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { hasCoordinates } from '../lib/geo';
import { prefersReducedMotion } from '../lib/motion';

const INDIA_CENTER = [22.5, 79];

const pinOf = (marker) => marker?.getElement()?.querySelector('.pm-pin');

/** Bounce a pin once (CSS animation; skipped under reduced motion by the stylesheet). */
function bounce(marker) {
  const pin = pinOf(marker);
  if (!pin) return;
  pin.classList.remove('pm-pin--bounce');
  void pin.offsetWidth; // restart the animation if it is already running
  pin.classList.add('pm-pin--bounce');
  pin.addEventListener('animationend', () => pin.classList.remove('pm-pin--bounce'), { once: true });
}

// CSS markers instead of Leaflet's default PNGs (which break under bundlers).
// Icons are cached so a re-render (e.g. hovering a card) keeps the same pin
// elements, and a running bounce or hover growth is not cut short.
const iconCache = new Map();
const markerIcon = (selected, rank) => {
  const key = `${selected ? 1 : 0}|${rank ?? ''}`;
  if (!iconCache.has(key)) iconCache.set(key, createIcon(selected, rank));
  return iconCache.get(key);
};

const createIcon = (selected, rank) =>
  rank
    ? L.divIcon({
        className: '',
        html: `<span class="pm-pin"><span class="pm-marker pm-marker--recommended${selected ? ' pm-marker--active' : ''}"><span class="pm-marker__rank">${rank}</span></span></span>`,
        iconSize: [32, 32],
        iconAnchor: [16, 32],
        popupAnchor: [0, -30],
      })
    : L.divIcon({
        className: '',
        html: `<span class="pm-pin"><span class="pm-marker${selected ? ' pm-marker--selected' : ''}"></span></span>`,
        iconSize: [26, 26],
        iconAnchor: [13, 26],
        popupAnchor: [0, -24],
      });

/** Fits the map to the given points, plus the user's location when known. */
function FitToMarkers({ points, userLocation }) {
  const map = useMap();
  const key = JSON.stringify([points, userLocation]);
  useEffect(() => {
    const all = userLocation ? [...points, [userLocation.latitude, userLocation.longitude]] : points;
    if (all.length === 0) map.setView(INDIA_CENTER, 4);
    else if (all.length === 1) map.setView(all[0], 13);
    else map.fitBounds(all, { padding: [32, 32], maxZoom: 13, animate: !prefersReducedMotion() });
  }, [key, map]); // key covers points and userLocation
  return null;
}

function FocusSelected({ recycler, markerRefs, nonce }) {
  const map = useMap();
  const id = recycler?.id;
  useEffect(() => {
    // Runs when a recycler is chosen (again), not when the list is re-sorted.
    if (!recycler || !hasCoordinates(recycler)) return undefined;
    const target = [recycler.latitude, recycler.longitude];
    const zoom = Math.max(map.getZoom(), 13);
    // Jump straight there when the user has asked for less motion.
    if (prefersReducedMotion()) {
      map.setView(target, zoom, { animate: false });
      markerRefs.current[recycler.id]?.openPopup();
      return undefined;
    }
    // Close any open popup first: its auto-pan would otherwise interrupt the flight.
    map.closePopup();
    map.flyTo(target, zoom, { duration: 0.8 });
    // When the flight lands: open the popup and bounce the pin once. The listener is
    // added a frame later so a move event already queued doesn't count as landing;
    // the timer covers a flight that ends without one.
    let done = false;
    const land = () => {
      if (done) return;
      done = true;
      const marker = markerRefs.current[recycler.id];
      marker?.openPopup();
      bounce(marker);
    };
    const frame = requestAnimationFrame(() => map.once('moveend', land));
    const timer = setTimeout(land, 1100);
    return () => {
      done = true;
      cancelAnimationFrame(frame);
      clearTimeout(timer);
      map.off('moveend', land);
    };
  }, [id, nonce, map, markerRefs]);
  return null;
}

/** The pin of the card under the cursor grows a little. */
function HighlightHovered({ hoveredId, markerRefs, deps }) {
  useEffect(() => {
    Object.entries(markerRefs.current).forEach(([rid, marker]) => {
      pinOf(marker)?.classList.toggle('pm-pin--hover', rid === hoveredId);
    });
  }, [hoveredId, markerRefs, deps]);
  return null;
}

/**
 * Map of recyclers that have coordinates. The list beside it remains the complete, accessible view.
 * `focusIds`: when given, the map zooms to just these recyclers (and the user) instead of all of them.
 * A recycler with a `rank` gets a numbered mustard pin.
 */
export default function RecyclerMap({ recyclers, selectedId, onSelect, userLocation, focusIds, focusNonce = 0, hoveredId = null }) {
  const markerRefs = useRef({});
  const mapped = useMemo(() => recyclers.filter(hasCoordinates), [recyclers]);
  const focused = focusIds ? mapped.filter((r) => focusIds.includes(r.id)) : mapped;
  const points = focused.map((r) => [r.latitude, r.longitude]);
  const selected = mapped.find((r) => r.id === selectedId) ?? null;

  return (
    <MapContainer
      center={INDIA_CENTER}
      zoom={4}
      scrollWheelZoom={false}
      className="h-full w-full"
      attributionControl
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      <FitToMarkers points={points} userLocation={userLocation} />
      <FocusSelected recycler={selected} markerRefs={markerRefs} nonce={focusNonce} />

      {userLocation && (
        <CircleMarker
          center={[userLocation.latitude, userLocation.longitude]}
          radius={8}
          pathOptions={{ color: '#ffffff', weight: 3, fillColor: '#1c1e1a', fillOpacity: 1 }}
        >
          <Popup>Your location</Popup>
        </CircleMarker>
      )}

      {mapped.map((r) => (
        <Marker
          key={r.id}
          position={[r.latitude, r.longitude]}
          icon={markerIcon(r.id === selectedId, r.rank)}
          title={r.rank ? `Recommended ${r.rank}: ${r.name}` : r.name}
          alt={r.rank ? `Recommended ${r.rank}: ${r.name}` : r.name}
          zIndexOffset={r.rank ? 1000 - r.rank : 0}
          ref={(m) => {
            if (m) markerRefs.current[r.id] = m;
          }}
          eventHandlers={{ click: () => onSelect(r.id) }}
        >
          <Popup>
            {r.rank && <span className="block text-sm">Recommended {r.rank}</span>}
            <strong className="block text-base">{r.name}</strong>
            <span className="block">{r.address}</span>
            <span className="block">
              {r.city}, {r.state}
            </span>
          </Popup>
        </Marker>
      ))}

      {/* After the markers, so it runs once they have swapped icons for a new selection. */}
      <HighlightHovered hoveredId={hoveredId} markerRefs={markerRefs} deps={`${selectedId}|${mapped.length}`} />
    </MapContainer>
  );
}
