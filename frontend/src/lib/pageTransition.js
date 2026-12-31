// Page transitions with the browser's View Transition API.
//
// The app uses <BrowserRouter>, and React Router's own `viewTransition` option only works with a data
// router, so this does it by hand: document.startViewTransition() takes a picture of the old page, then
// the router update runs inside flushSync() so React renders the new page synchronously, and the browser
// animates between the two (styles in index.css, "Page transitions").
//
// Browsers without the API, and people who ask for reduced motion, navigate normally.
import { useEffect, useLayoutEffect, useRef } from 'react';
import { flushSync } from 'react-dom';
import { useLocation, useNavigate } from 'react-router-dom';
import { preloadPath } from '../routes';

const REDUCED_MOTION = '(prefers-reduced-motion: reduce)';
// The update waits at most this long for a page download, so a slow network never freezes the screen.
const MAX_WAIT_MS = 1500;

export function canTransition() {
  return typeof document.startViewTransition === 'function' && !window.matchMedia?.(REDUCED_MOTION).matches;
}

let running = null;

/**
 * Start one page transition. `dir` is 'forward' (new page from the right) or 'back' (from the left).
 * A new call while one is running makes the browser skip the old one, so nothing queues up.
 */
function runPageTransition(dir, from, to, prepare, update) {
  const root = document.documentElement;
  root.dataset.pageDir = dir;
  // Between the Dashboard and Scan, the "Scan a device" button and the Scan heading morph into each other.
  if ((from === '/' && to === '/scan') || (from === '/scan' && to === '/')) root.dataset.morph = 'scan';
  else delete root.dataset.morph;
  root.classList.add('pm-vt');
  const main = document.getElementById('main');
  const oldTop = main ? main.getBoundingClientRect().top : 0;
  const transition = document.startViewTransition(async () => {
    await Promise.race([prepare(), new Promise((resolve) => setTimeout(resolve, MAX_WAIT_MS))]);
    flushSync(update);
    // The new page starts at the top of the window. Keep the old page's picture where it was on screen
    // (e.g. after a click in the footer of a long page), so it leaves from there instead of jumping.
    const newTop = main ? main.getBoundingClientRect().top : 0;
    root.style.setProperty('--pm-old-y', `${Math.round(oldTop - newTop)}px`);
  });
  running = transition;
  const done = () => {
    if (running !== transition) return; // a newer transition owns the classes now
    running = null;
    root.classList.remove('pm-vt');
    delete root.dataset.pageDir;
    delete root.dataset.morph;
    root.style.removeProperty('--pm-old-y');
  };
  transition.finished.then(done, done);
  // A skipped transition rejects these; that is expected and not an error.
  transition.ready.catch(() => {});
  transition.updateCallbackDone.catch(() => {});
}

// Back and forward. This listener is added when the module loads, before the router adds its own, so it
// runs first and can hold the router's update until the old page has been pictured.
let popHandler = null;
if (typeof window !== 'undefined') {
  window.addEventListener('popstate', (event) => popHandler?.(event), true);
}

/** The internal link (same origin, same tab) an element belongs to, as a URL; otherwise null. */
function internalLink(element) {
  const link = element instanceof Element ? element.closest('a[href]') : null;
  if (!link || (link.target && link.target !== '_self') || link.hasAttribute('download')) return null;
  const url = new URL(link.href, window.location.href);
  return url.origin === window.location.origin ? url : null;
}

/**
 * Animate moves between pages: link clicks, and the browser's back and forward buttons.
 * `order(pathname)` gives a page's place in the main menu (-1 if it is not in it); it decides the direction.
 */
export function usePageTransitions(order) {
  const navigate = useNavigate();
  const location = useLocation();
  const here = useRef(location.pathname);
  const historyIndex = useRef(window.history.state?.idx ?? 0);
  const navigateRef = useRef(navigate);
  const orderRef = useRef(order);
  navigateRef.current = navigate;
  orderRef.current = order;

  useLayoutEffect(() => {
    if (here.current !== location.pathname) document.documentElement.dataset.navigated = '';
    here.current = location.pathname;
    historyIndex.current = window.history.state?.idx ?? historyIndex.current;
  }, [location]);

  useEffect(() => {
    let latest = 0;
    let replaying = false;
    let pressed = null; // where a press landed while a transition was running

    const direction = (from, to, fallback) => {
      const a = orderRef.current(from);
      const b = orderRef.current(to);
      if (a >= 0 && b >= 0 && a !== b) return b > a ? 'forward' : 'back';
      return fallback;
    };

    function go(url) {
      const ticket = ++latest;
      runPageTransition(
        direction(here.current, url.pathname, 'forward'),
        here.current,
        url.pathname,
        () => preloadPath(url.pathname),
        () => {
          // Only the most recent click navigates, even if an older page download finishes later.
          if (ticket === latest) navigateRef.current(`${url.pathname}${url.search}${url.hash}`);
        },
      );
    }

    // While a transition runs, the browser sends every press to <html>. Finish the transition at once
    // so the click that follows can be matched to what is really under the pointer (see onClick).
    function onPointerDown(event) {
      pressed = null;
      if (!running || !event.isPrimary || event.button !== 0) return;
      pressed = { x: event.clientX, y: event.clientY };
      running.skipTransition();
    }

    function onClick(event) {
      let target = event.target;
      const press = pressed;
      pressed = null;
      if (press && target === document.documentElement) {
        target = document.elementFromPoint(press.x, press.y);
        if (!target || target === document.documentElement) return;
        if (!internalLink(target)) {
          // A button or similar: hand it the click it should have had.
          const control = target.closest('button, [role="button"], summary, label');
          if (control) {
            event.preventDefault();
            control.click();
          }
          return;
        }
      }
      if (event.defaultPrevented || event.button !== 0) return;
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const url = internalLink(target);
      if (!url) return;
      // Same page (e.g. a different tab of History): the router handles it, nothing to animate.
      if (url.pathname === here.current) return;
      if (!canTransition()) {
        if (press) {
          event.preventDefault();
          navigateRef.current(`${url.pathname}${url.search}${url.hash}`);
        }
        return; // otherwise React Router navigates normally
      }
      // React Router's Link skips its own navigation when the click is already handled.
      event.preventDefault();
      go(url);
    }

    popHandler = (event) => {
      if (replaying || !canTransition() || window.location.pathname === here.current) return;
      event.stopImmediatePropagation();
      latest += 1; // a pending click navigation is now out of date
      const to = window.location.pathname;
      const index = event.state?.idx;
      const fallback = index != null && index < historyIndex.current ? 'back' : 'forward';
      runPageTransition(
        direction(here.current, to, fallback),
        here.current,
        to,
        () => preloadPath(to),
        () => {
          // The browser has already changed the address: replay the event for the router.
          replaying = true;
          try {
            window.dispatchEvent(new PopStateEvent('popstate', { state: window.history.state }));
          } finally {
            replaying = false;
          }
        },
      );
    };

    // Download a page as soon as a link to it is hovered or focused, so no spinner shows mid-transition.
    function onIntent(event) {
      const url = internalLink(event.target);
      if (url && url.pathname !== here.current) preloadPath(url.pathname);
    }

    document.addEventListener('pointerdown', onPointerDown, true);
    document.addEventListener('click', onClick, true);
    document.addEventListener('pointerover', onIntent, { passive: true });
    document.addEventListener('focusin', onIntent);
    return () => {
      popHandler = null;
      document.removeEventListener('pointerdown', onPointerDown, true);
      document.removeEventListener('click', onClick, true);
      document.removeEventListener('pointerover', onIntent);
      document.removeEventListener('focusin', onIntent);
    };
  }, []);
}
