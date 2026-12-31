/**
 * Decorative leaves in the bottom-right corner of the Dashboard.
 * A fixed layer behind all content: hidden from assistive technology and
 * never catches clicks. Sizes and opacity per screen are in index.css (.pm-leaves).
 */
export default function LeavesBackdrop() {
  return (
    <div className="pm-leaves" aria-hidden="true">
      <img src="/leaves.webp" alt="" width="698" height="698" decoding="async" fetchpriority="low" draggable="false" />
    </div>
  );
}
