import { useEffect, useMemo, useRef } from 'react';
import { CircleMarker, MapContainer, Marker, Popup, TileLayer, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { hasCoordinates } from '../lib/geo';

const INDIA_CENTER = [22.5, 79];

const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

// CSS markers instead of Leaflet's default PNGs (which break under bundlers).
const markerIcon = (selected, rank) =>
  rank
    ? L.divIcon({
        className: '',
        html: `<span class="pm-marker pm-marker--recommended${selected ? ' pm-marker--active' : ''}"><span class="pm-marker__rank">${rank}</span></span>`,
        iconSize: [32, 32],
        iconAnchor: [16, 32],
        popupAnchor: [0, -30],
      })
    : L.divIcon({
        className: '',
        html: `<span class="pm-marker${selected ? ' pm-marker--selected' : ''}"></span>`,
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

function FocusSelected({ recycler, markerRefs }) {
  const map = useMap();
  const id = recycler?.id;
  useEffect(() => {
    // Runs when the selection changes, not when the list is re-sorted.
    if (!recycler || !hasCoordinates(recycler)) return;
    const target = [recycler.latitude, recycler.longitude];
    const zoom = Math.max(map.getZoom(), 13);
    // Jump straight there when the user has asked for less motion.
    if (prefersReducedMotion()) map.setView(target, zoom, { animate: false });
    else map.flyTo(target, zoom, { duration: 0.6 });
    markerRefs.current[recycler.id]?.openPopup();
  }, [id, map, markerRefs]);
  return null;
}

/**
 * Map of recyclers that have coordinates. The list beside it remains the complete, accessible view.
 * `focusIds`: when given, the map zooms to just these recyclers (and the user) instead of all of them.
 * A recycler with a `rank` gets a numbered mustard pin.
 */
export default function RecyclerMap({ recyclers, selectedId, onSelect, userLocation, focusIds }) {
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
      <FocusSelected recycler={selected} markerRefs={markerRefs} />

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
    </MapContainer>
  );
}
