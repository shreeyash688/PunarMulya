// The backend does not store scan photos, so the photo used for a scan is kept
// in memory for this browser tab only. It is gone after a page refresh.
const photos = new Map();

export function savePhoto(scanId, file) {
  if (scanId && file) photos.set(scanId, file);
}

export function getPhoto(scanId) {
  return photos.get(scanId) ?? null;
}
