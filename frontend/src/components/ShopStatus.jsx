import { BadgeCheck, Clock } from 'lucide-react';

/**
 * Read-only verification status. The backend only has is_verified (true/false);
 * an administrator sets it, the shop owner can't.
 */
export default function ShopStatus({ verified }) {
  return verified ? (
    <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-sage px-3 py-0.5 text-sm text-forest">
      <BadgeCheck size={14} aria-hidden="true" /> Verified
    </span>
  ) : (
    <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-sand px-3 py-0.5 text-sm text-ink">
      <Clock size={14} aria-hidden="true" /> Pending Approval
    </span>
  );
}
