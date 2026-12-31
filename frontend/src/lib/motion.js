// Small motion hooks. Everything here animates transform/opacity (or a CSS
// variable read by a transform) and switches itself off when the user asks
// for reduced motion. Cursor effects also need a laptop-sized screen and a
// real mouse, so phones and touch screens behave exactly as before.
import { useEffect, useState } from 'react';

export const REDUCED_MOTION = '(prefers-reduced-motion: reduce)';
export const FINE_CURSOR = '(min-width: 1024px) and (hover: hover) and (pointer: fine)';

const matches = (query) => typeof window !== 'undefined' && window.matchMedia?.(query).matches;

export const prefersReducedMotion = () => matches(REDUCED_MOTION);
/** True when cursor effects should run: big screen, mouse, and motion allowed. */
export const cursorEffectsOn = () => matches(FINE_CURSOR) && !prefersReducedMotion();

export function useMediaQuery(query) {
  const [value, setValue] = useState(() => matches(query));
  useEffect(() => {
    const list = window.matchMedia?.(query);
    if (!list) return undefined;
    const update = () => setValue(list.matches);
    update();
    list.addEventListener('change', update);
    return () => list.removeEventListener('change', update);
  }, [query]);
  return value;
}

export const useReducedMotion = () => useMediaQuery(REDUCED_MOTION);

export function useCursorEffects() {
  const fine = useMediaQuery(FINE_CURSOR);
  const reduced = useReducedMotion();
  return fine && !reduced;
}

/**
 * Attach pointer handlers to `ref` only while cursor effects are on.
 * `move(event, rect, el)` runs at most once per frame; `leave(el)` resets.
 */
export function usePointerEffect(ref, move, leave, enabled = true) {
  const on = useCursorEffects() && enabled;
  useEffect(() => {
    const el = ref.current;
    if (!on || !el) return undefined;
    let frame = 0;
    let last = null;
    const onMove = (event) => {
      last = event;
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        if (last) move(last, el.getBoundingClientRect(), el);
      });
    };
    const onLeave = () => {
      cancelAnimationFrame(frame);
      frame = 0;
      last = null;
      leave(el);
    };
    el.addEventListener('pointermove', onMove);
    el.addEventListener('pointerleave', onLeave);
    return () => {
      el.removeEventListener('pointermove', onMove);
      el.removeEventListener('pointerleave', onLeave);
      onLeave();
    };
    // move/leave are stable module-level functions in every caller.
  }, [on, ref, move, leave]);
}

// Magnetic pull: the element drifts up to 5px toward the cursor.
const MAGNET_PX = 5;
const magnetMove = (e, r, el) => {
  const x = ((e.clientX - r.left) / r.width - 0.5) * 2 * MAGNET_PX;
  const y = ((e.clientY - r.top) / r.height - 0.5) * 2 * MAGNET_PX;
  el.style.translate = `${x.toFixed(1)}px ${y.toFixed(1)}px`;
};
const magnetLeave = (el) => {
  el.style.translate = '';
};
export const useMagnetic = (ref, enabled) => usePointerEffect(ref, magnetMove, magnetLeave, enabled);

// Very slight 3D tilt (max 3 degrees) toward the cursor.
const TILT_DEG = 3;
const tiltMove = (e, r, el) => {
  const px = (e.clientX - r.left) / r.width - 0.5;
  const py = (e.clientY - r.top) / r.height - 0.5;
  el.style.transform = `perspective(900px) rotateX(${(-py * TILT_DEG * 2).toFixed(2)}deg) rotateY(${(px * TILT_DEG * 2).toFixed(2)}deg)`;
};
const tiltLeave = (el) => {
  el.style.transform = '';
};
export const useTilt = (ref) => usePointerEffect(ref, tiltMove, tiltLeave);

// Soft light that follows the cursor: sets --spot-x / --spot-y for CSS (.fx-spotlight).
const spotMove = (e, r, el) => {
  el.style.setProperty('--spot-x', `${Math.round(e.clientX - r.left)}px`);
  el.style.setProperty('--spot-y', `${Math.round(e.clientY - r.top)}px`);
  el.dataset.spot = 'on';
};
const spotLeave = (el) => {
  delete el.dataset.spot;
};
export const useSpotlight = (ref) => usePointerEffect(ref, spotMove, spotLeave);

/**
 * Counts from 0 up to `target` once, easing out. The real figure is always
 * available straight away for screen readers (render it separately); this is
 * only the visible number. Under reduced motion it shows the target at once.
 */
export function useCountUp(target, duration = 900) {
  const reduced = useReducedMotion();
  const [value, setValue] = useState(reduced ? target : 0);
  useEffect(() => {
    if (reduced || !Number.isFinite(target)) {
      setValue(target);
      return undefined;
    }
    let frame;
    const start = performance.now();
    const tick = (now) => {
      const t = Math.min(1, (now - start) / duration);
      setValue(target * (1 - (1 - t) ** 3));
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [target, duration, reduced]);
  return value;
}
