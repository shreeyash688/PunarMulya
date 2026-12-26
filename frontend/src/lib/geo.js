export function hasCoordinates(r) {
  return (
    typeof r.latitude === 'number' &&
    typeof r.longitude === 'number' &&
    Math.abs(r.latitude) <= 90 &&
    Math.abs(r.longitude) <= 180
  );
}

/** Great-circle distance in kilometres. */
export function distanceKm(a, b) {
  const rad = (d) => (d * Math.PI) / 180;
  const dLat = rad(b.latitude - a.latitude);
  const dLon = rad(b.longitude - a.longitude);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.latitude)) * Math.cos(rad(b.latitude)) * Math.sin(dLon / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.sqrt(h));
}

export function formatDistance(km) {
  if (km < 1) return `${Math.round(km * 1000)} m`;
  return `${km < 10 ? km.toFixed(1) : Math.round(km).toLocaleString('en-IN')} km`;
}

export function directionsUrl(r) {
  return `https://www.openstreetmap.org/directions?route=%3B${r.latitude}%2C${r.longitude}`;
}

export function geolocationErrorMessage(error) {
  if (error?.code === 1) return 'Location access was blocked. Allow it in your browser settings, or search by city instead.';
  if (error?.code === 3) return 'Finding your location took too long. Try again, or search by city.';
  return 'Your location could not be found. Search by city instead.';
}
