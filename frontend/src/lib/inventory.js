import { getScanEstimates } from './endpoints';

/** device_id -> scans (newest first; the backend already sorts by scanned_at desc). */
export function groupScansByDevice(scans) {
  const map = new Map();
  for (const scan of scans) {
    if (!map.has(scan.device_id)) map.set(scan.device_id, []);
    map.get(scan.device_id).push(scan);
  }
  for (const list of map.values()) {
    list.sort((a, b) => (a.scanned_at < b.scanned_at ? 1 : -1));
  }
  return map;
}

export function latestCompletedScan(scans = []) {
  return scans.find((s) => s.scan_status === 'completed') ?? null;
}

/**
 * Total estimated value per scan id. There is no bulk endpoint, so this makes
 * one GET /material-estimates/scan/{id} call per scan. Failed calls are left out.
 */
export async function fetchScanTotals(scanIds) {
  const results = await Promise.allSettled(scanIds.map((id) => getScanEstimates(id)));
  const totals = {};
  results.forEach((result, i) => {
    if (result.status === 'fulfilled') {
      totals[scanIds[i]] = result.value.reduce((sum, e) => sum + (Number(e.estimated_value) || 0), 0);
    }
  });
  return totals;
}
