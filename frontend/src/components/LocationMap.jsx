import { useEffect, useMemo } from 'react';
import { MapContainer, Marker, TileLayer, useMap, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

const INDIA_CENTER = [22.5, 79];

const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

const pinIcon = L.divIcon({
  className: '',
  html: '<span class="pm-marker pm-marker--selected"></span>',
  iconSize: [26, 26],
  iconAnchor: [13, 26],
});

/** Tap or click the map to place the pin; reports the centre so a button can drop the pin there. */
function MapEvents({ onPick, onCentre, disabled }) {
  const map = useMapEvents({
    click(event) {
      if (!disabled) onPick(event.latlng);
    },
    moveend() {
      onCentre(map.getCenter());
    },
  });
  useEffect(() => {
    onCentre(map.getCenter());
  }, [map, onCentre]);
  return null;
}

/** Moves the map to the pin when it was set from outside the map (current location). */
function FollowPin({ value, focusKey }) {
  const map = useMap();
  useEffect(() => {
    if (!value || !focusKey) return;
    const target = [value.latitude, value.longitude];
    const zoom = Math.max(map.getZoom(), 16);
    if (prefersReducedMotion()) map.setView(target, zoom, { animate: false });
    else map.flyTo(target, zoom, { duration: 0.6 });
    // Only when a new outside position arrives, not on every drag.
  }, [focusKey]); // eslint-disable-line react-hooks/exhaustive-deps
  return null;
}

export default function LocationMap({ value, onPick, onCentre, focusKey, disabled }) {
  const handlers = useMemo(
    () => ({
      dragend(event) {
        onPick(event.target.getLatLng());
      },
    }),
    [onPick],
  );

  return (
    <MapContainer
      center={value ? [value.latitude, value.longitude] : INDIA_CENTER}
      zoom={value ? 16 : 4}
      scrollWheelZoom={false}
      className="h-full w-full"
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      <MapEvents onPick={onPick} onCentre={onCentre} disabled={disabled} />
      <FollowPin value={value} focusKey={focusKey} />
      {value && (
        <Marker
          position={[value.latitude, value.longitude]}
          icon={pinIcon}
          draggable={!disabled}
          eventHandlers={handlers}
          title="Shop location"
          alt="Shop location pin"
          keyboard={false}
        />
      )}
    </MapContainer>
  );
}
