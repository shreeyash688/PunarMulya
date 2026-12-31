import { useEffect, useRef } from 'react';
import { useCursorEffects } from '../lib/motion';

// Small leaves around the recycle image: position (% of the image box), size,
// shade, drift duration and start offset so they never move in step.
const LEAVES = [
  { left: '6%', top: '14%', size: 22, tone: 'light', drift: '19s', delay: '-3s', r: '20deg' },
  { left: '88%', top: '8%', size: 16, tone: 'dark', drift: '23s', delay: '-11s', r: '-35deg' },
  { left: '94%', top: '58%', size: 20, tone: 'light', drift: '17s', delay: '-6s', r: '60deg' },
  { left: '-4%', top: '64%', size: 18, tone: 'dark', drift: '21s', delay: '-14s', r: '-10deg' },
  { left: '48%', top: '-4%', size: 14, tone: 'light', drift: '25s', delay: '-8s', r: '110deg' },
];

const PARALLAX_PX = 14;

/**
 * Decorative leaves behind the Dashboard's greeting and summary card.
 * A layer behind that content: hidden from assistive technology and
 * never catches clicks. Sizes and opacity per screen are in index.css (.pm-leaves).
 * A few small leaves drift slowly (CSS, off under reduced motion), and on
 * laptops with a mouse the image shifts a little with the cursor.
 */
export default function LeavesBackdrop() {
  const artRef = useRef(null);
  const cursor = useCursorEffects();

  useEffect(() => {
    const art = artRef.current;
    if (!cursor || !art) return undefined;
    let frame = 0;
    let last = null;
    const onMove = (event) => {
      last = event;
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        const x = (last.clientX / window.innerWidth - 0.5) * 2 * PARALLAX_PX;
        const y = (last.clientY / window.innerHeight - 0.5) * 2 * PARALLAX_PX;
        art.style.translate = `${x.toFixed(1)}px ${y.toFixed(1)}px`;
      });
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => {
      window.removeEventListener('pointermove', onMove);
      cancelAnimationFrame(frame);
      art.style.translate = '';
    };
  }, [cursor]);

  return (
    <div className="pm-leaves" aria-hidden="true">
      <div ref={artRef} className="pm-leaves__art">
        <img src="/leaves.webp" alt="" width="698" height="698" decoding="async" fetchpriority="low" draggable="false" />
        {LEAVES.map((leaf, i) => (
          <svg
            key={i}
            className={`pm-leaf pm-leaf--${leaf.tone}`}
            viewBox="0 0 24 24"
            width={leaf.size}
            height={leaf.size}
            style={{ left: leaf.left, top: leaf.top, '--drift': leaf.drift, '--delay': leaf.delay, '--r': leaf.r }}
          >
            <path fill="currentColor" d="M12 2C6.5 5.5 4 10.5 5.2 16.2 6 19.6 8.6 21.6 12 22c3.4-.4 6-2.4 6.8-5.8C20 10.5 17.5 5.5 12 2Z" />
            <path d="M12 6v15" stroke="white" strokeOpacity="0.55" strokeWidth="1.1" strokeLinecap="round" fill="none" />
          </svg>
        ))}
      </div>
    </div>
  );
}
