import { componentLabel } from './format';

/** detection_results is a list today; accept { detections: [...] } too in case the AI module wraps it. */
export function normaliseDetections(results) {
  const list = Array.isArray(results) ? results : Array.isArray(results?.detections) ? results.detections : [];
  return list
    .filter((d) => d && typeof d.component_name === 'string')
    .sort((a, b) => (b.confidence ?? 0) - (a.confidence ?? 0));
}

/** "Circuit board, Battery" for a scan, or a status-based fallback. */
export function partsSummary(scan) {
  if (scan.scan_status === 'failed') return 'Analysis failed';
  if (scan.scan_status === 'pending') return 'Waiting for a photo';
  if (scan.scan_status === 'processing') return 'Analysing…';
  const names = [...new Set(normaliseDetections(scan.detection_results).map((d) => componentLabel(d.component_name)))];
  return names.length ? names.join(', ') : 'No parts detected';
}

export const SCAN_STATUSES = ['completed', 'failed', 'pending', 'processing'];
export const RECYCLING_STATUSES = ['pending', 'collected', 'processing', 'recycled'];
