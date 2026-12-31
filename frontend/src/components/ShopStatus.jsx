import { BadgeCheck, Clock } from 'lucide-react';

/**
 * Shows whether the shop is publicly visible to people searching for recyclers.
 */
export default function ShopStatus({ verified }) {
  return verified ? (
    <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-sage px-3 py-0.5 text-sm text-forest">
      <BadgeCheck size={14} aria-hidden="true" /> Publicly Visible
    </span>
  ) : (
    <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-sand px-3 py-0.5 text-sm text-ink">
      <Clock size={14} aria-hidden="true" /> Not Publicly Visible
    </span>
  );
}