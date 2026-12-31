import { Suspense, lazy, useCallback, useRef, useState } from 'react';
import { Crosshair, LocateFixed, MapPinned, X } from 'lucide-react';
import { Button } from './ui';
import { roundCoordinate } from '../lib/shop';

// Leaflet is only downloaded when the form is shown.
const LocationMap = lazy(() => import('./LocationMap'));

function locationErrorMessage(error) {
  if (error?.code === 1) {
    return 'Location access was blocked. You can still tap the map to place the pin, or leave the location empty.';
  }
  if (error?.code === 3) return 'Finding your location took too long. Try again, or place the pin on the map.';
  return 'Your location could not be found. Place the pin on the map instead, or leave it empty.';
}

/**
 * Optional shop location as latitude and longitude.
 * Three ways to set it: current location, tapping the map, or (for keyboard
 * users) moving the map with the arrow keys and dropping the pin at its centre.
 */
export default function LocationPicker({ value, onChange, error, disabled = false }) {
  const [locating, setLocating] = useState(false);
  const [message, setMessage] = useState('');
  const [focusKey, setFocusKey] = useState(0);
  const centre = useRef(null);

  const set = useCallback(
    (latlng) => {
      setMessage('');
      onChange({ latitude: roundCoordinate(latlng.lat), longitude: roundCoordinate(latlng.lng) });
    },
    [onChange],
  );
  const handleCentre = useCallback((c) => {
    centre.current = c;
  }, []);

  function locateMe() {
    if (!navigator.geolocation) {
      setMessage('This browser can’t share your location. Place the pin on the map instead, or leave it empty.');
      return;
    }
    setLocating(true);
    setMessage('');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        set({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setFocusKey((k) => k + 1);
        setLocating(false);
      },
      (err) => {
        setMessage(locationErrorMessage(err));
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 60000 },
    );
  }

  return (
    <fieldset className="min-w-0" disabled={disabled} aria-describedby="shop-location-hint">
      <legend className="font-medium">Location on the map (optional)</legend>
      <p id="shop-location-hint" className="text-sm text-muted">
        Helps people find your shop on the recycler map. Tap the map to place the pin, then drag it to adjust.
      </p>

      <div className="mt-3 flex flex-wrap gap-2">
        <Button variant="secondary" onClick={locateMe} disabled={disabled || locating}>
          <LocateFixed size={18} aria-hidden="true" />
          {locating ? 'Finding you…' : 'Use my current location'}
        </Button>
        <Button
          variant="ghost"
          onClick={() => centre.current && set(centre.current)}
          disabled={disabled}
          aria-describedby="shop-location-centre-hint"
        >
          <Crosshair size={18} aria-hidden="true" /> Pin at map centre
        </Button>
        {value && (
          <Button variant="ghost" onClick={() => onChange(null)} disabled={disabled}>
            <X size={18} aria-hidden="true" /> Remove pin
          </Button>
        )}
      </div>
      <p id="shop-location-centre-hint" className="sr-only">
        Focus the map and use the arrow keys and plus or minus to move it, then use this button to drop the pin at the
        centre.
      </p>

      {message && (
        <p role="status" className="mt-3 text-sm text-ink">
          {message}
        </p>
      )}

      <div
        role="region"
        aria-label="Map for choosing the shop location"
        className={`relative isolate mt-4 h-64 overflow-hidden rounded-2xl border bg-sand sm:h-80 ${
          error ? 'border-clay' : 'border-ink/15'
        }`}
      >
        <Suspense fallback={<div className="grid h-full place-items-center text-ink/80">Loading map…</div>}>
          <LocationMap value={value} onPick={set} onCentre={handleCentre} focusKey={focusKey} disabled={disabled} />
        </Suspense>
        {/* Crosshair marks the map centre for "Pin at map centre". */}
        <span
          className="pointer-events-none absolute left-1/2 top-1/2 z-[500] size-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-ink/60"
          aria-hidden="true"
        />
      </div>

      <p className="num mt-2 flex items-center gap-1.5 text-sm text-muted" aria-live="polite">
        <MapPinned size={16} aria-hidden="true" />
        {value ? `Pin at ${value.latitude.toFixed(5)}, ${value.longitude.toFixed(5)}` : 'No pin placed'}
      </p>
      {error && <p className="mt-1.5 text-sm text-clay">{error}</p>}
    </fieldset>
  );
}
