import { Suspense, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { LogOut, Menu, X } from 'lucide-react';
import { useAuth } from '../auth/AuthProvider';
import { USE_MOCK } from '../lib/config';
import AccountMenu from './AccountMenu';
import { preloadMainPages } from '../routes';
import { Button, LoadingState, SampleBadge } from './ui';

export const NAV_ITEMS = [
  { to: '/', label: 'Dashboard', end: true },
  { to: '/scan', label: 'Scan' },
  { to: '/inventory', label: 'Inventory' },
  { to: '/recyclers', label: 'Recyclers' },
  { to: '/history', label: 'History' },
];

// The active tab's dark background is the shared liquid pill (LiquidNav), so the link itself only changes colour.
function navClass({ isActive }) {
  return `pm-liquid-nav__link inline-flex min-h-11 items-center rounded-full px-4 ${
    isActive ? '' : 'text-muted hover:bg-ink/5 hover:text-ink'
  }`;
}

/** Index of the main nav tab that matches a path, the same way NavLink decides "active"; -1 for other pages. */
function navIndex(pathname) {
  return NAV_ITEMS.findIndex((item) =>
    item.end ? pathname === item.to : pathname === item.to || pathname.startsWith(`${item.to}/`),
  );
}

const WAVE_QUERY = '(min-width: 768px) and (prefers-reduced-motion: no-preference)';
const FADE_QUERY = '(max-width: 767.98px) and (prefers-reduced-motion: no-preference)';
// The wave takes 480 ms; this only removes it if its animationend event never arrives.
const WAVE_MS = 520;

/**
 * Desktop nav whose dark pill flows between tabs. The pill and its trailing droplet live in their own
 * layer behind the links; only that layer gets the gooey SVG filter, so the link text stays sharp.
 */
function LiquidNav({ pathname }) {
  const listRef = useRef(null);
  const last = useRef(null); // { left, right, center } of the pill after the last move
  const [state, setState] = useState({ ready: false, drop: null });

  useLayoutEffect(() => {
    const list = listRef.current;
    if (!list) return undefined;
    let frame;
    const place = (moving) => {
      const link = list.querySelector('[aria-current="page"]');
      if (!link) {
        list.style.setProperty('--pill-o', '0');
        last.current = null;
        return;
      }
      const left = link.offsetLeft;
      const right = list.clientWidth - (left + link.offsetWidth);
      const center = left + link.offsetWidth / 2;
      const before = last.current;
      const dir = before && center < before.center ? 'left' : 'right';
      // Set straight on the element, before the new position: the direction picks which edge leads, and it
      // must already be in place when the browser starts the transition (other code may measure layout first).
      if (moving && before) list.dataset.dir = dir;
      list.style.setProperty('--pill-l', `${left}px`);
      list.style.setProperty('--pill-r', `${right}px`);
      list.style.setProperty('--pill-o', '1');
      last.current = { left, right, center };
      if (moving && before && Math.abs(before.center - center) > 1) {
        // A new key restarts the droplet from the old tab, so fast clicks never queue up.
        // The droplet ends just inside the new pill's trailing edge, where it is absorbed.
        const to = dir === 'right' ? left + 10 : left + link.offsetWidth - 10;
        setState((s) => ({ ...s, drop: { id: (s.drop?.id ?? 0) + 1, from: before.center, to } }));
      }
    };
    place(true);
    // Transitions only switch on after the first placement, so the pill never slides in on page load.
    frame = requestAnimationFrame(() => setState((s) => (s.ready ? s : { ...s, ready: true })));
    // Fonts loading or the window resizing change tab widths: follow them without the liquid effect.
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(() => place(false));
    observer?.observe(list);
    return () => {
      cancelAnimationFrame(frame);
      observer?.disconnect();
    };
  }, [pathname]);

  return (
    <nav aria-label="Main" className="hidden md:block">
      <div
        ref={listRef}
        className="pm-liquid-nav relative"
        data-ready={state.ready || undefined}
      >
        <span aria-hidden="true" className="pm-liquid-nav__goo">
          <span className="pm-liquid-nav__pill" />
          {state.drop && (
            <span
              key={state.drop.id}
              className="pm-liquid-nav__drop"
              style={{ '--drop-from': `${state.drop.from}px`, '--drop-to': `${state.drop.to}px` }}
            />
          )}
        </span>
        <ul className="flex items-center gap-1">
          {NAV_ITEMS.map((item) => (
            <li key={item.to}>
              <NavLink to={item.to} end={item.end} className={navClass}>
                {item.label}
              </NavLink>
            </li>
          ))}
        </ul>
      </div>
      {/* Gooey filter: blur, then sharpen the alpha so the pill and droplet melt together at their edges. */}
      <svg width="0" height="0" className="absolute" aria-hidden="true" focusable="false">
        <filter id="pm-goo" x="-20%" y="-50%" width="140%" height="200%" colorInterpolationFilters="sRGB">
          <feGaussianBlur in="SourceGraphic" stdDeviation="5" result="blur" />
          <feColorMatrix in="blur" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 22 -10" result="goo" />
          <feComposite in="SourceGraphic" in2="goo" operator="atop" />
        </filter>
      </svg>
    </nav>
  );
}

/** Forest-to-sage wave with curved edges that sweeps over the content area. Decorative and never clickable. */
function PageWave({ wave, onDone }) {
  return (
    <div
      aria-hidden="true"
      className="pm-wave"
      data-dir={wave.dir}
      style={{ top: wave.top, left: wave.left, width: wave.width, height: wave.height }}
    >
      <svg className="pm-wave__body" viewBox="0 0 160 100" preserveAspectRatio="none" onAnimationEnd={onDone}>
        <defs>
          <linearGradient id={`pm-wave-fill-${wave.id}`} x1="0" x2="1" y1="0" y2="0">
            <stop offset="0" stopColor="#e3ede4" />
            <stop offset="0.45" stopColor="#8fb39d" />
            <stop offset="1" stopColor="#1f5c43" />
          </linearGradient>
        </defs>
        <path
          d="M12 0 H148 C162 22 138 46 152 64 S158 92 148 100 H12 C22 82 2 58 8 40 S4 12 12 0 Z"
          fill={`url(#pm-wave-fill-${wave.id})`}
        />
      </svg>
    </div>
  );
}

export default function Layout() {
  const [menuOpen, setMenuOpen] = useState(false);
  const { signOut } = useAuth();
  const location = useLocation();
  const menuButtonRef = useRef(null);
  const firstRender = useRef(true);
  const areaRef = useRef(null);
  const mainRef = useRef(null);
  const lastPath = useRef(location.pathname);
  const pageTimer = useRef(0);
  // page.mode: 'wave' (tablet and desktop) or 'fade' (phones), kept until the next page change so blocks
  // that appear later (after data loads) enter the same way; null on the first page and with reduced motion.
  const [page, setPage] = useState({ mode: null, wave: null });

  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => preloadMainPages(), []);

  // Page transition. Runs before paint, after the new page (or its loading state) is already rendered,
  // so data loading is never held back. Not on the first page load; reduced motion gets nothing.
  useLayoutEffect(() => {
    // Same path as before: the first page load (or React re-running the effect), so no transition.
    if (lastPath.current === location.pathname) return;
    const index = navIndex(location.pathname);
    const previous = navIndex(lastPath.current);
    lastPath.current = location.pathname;
    const media = (query) => window.matchMedia?.(query).matches ?? false;
    window.clearTimeout(pageTimer.current);
    if (media(WAVE_QUERY) && areaRef.current && mainRef.current) {
      const area = areaRef.current.getBoundingClientRect();
      const main = mainRef.current.getBoundingClientRect();
      // Starts just under the header, ends at the bottom of the screen (the page scrolls to the top next).
      const top = main.top - area.top - 16;
      const areaTopInPage = area.top + window.scrollY;
      const height = Math.max(240, Math.min(area.height - top, window.innerHeight - (areaTopInPage + top)));
      // Towards the clicked tab: right when moving to a tab further right, left when moving back.
      const dir = index >= 0 && previous >= 0 && index < previous ? 'left' : 'right';
      setPage((p) => ({
        mode: 'wave',
        wave: { id: (p.wave?.id ?? 0) + 1, dir, top, left: main.left - area.left, width: main.width, height },
      }));
      pageTimer.current = window.setTimeout(() => setPage((p) => ({ ...p, wave: null })), WAVE_MS);
    } else if (media(FADE_QUERY)) {
      setPage({ mode: 'fade', wave: null });
    } else {
      setPage({ mode: null, wave: null });
    }
  }, [location.pathname]);

  useEffect(() => () => window.clearTimeout(pageTimer.current), []);

  // After moving to another page: start at the top and move focus to the new
  // page's heading, so screen reader and keyboard users know the page changed.
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    window.scrollTo(0, 0);
    // A page that is still downloading has no heading yet: wait for it (up to ~1 s), then fall back to <main>.
    let frame;
    let tries = 0;
    const focusHeading = () => {
      const heading = document.querySelector('#main h1');
      if (heading || tries++ > 60) {
        (heading ?? document.getElementById('main'))?.focus({ preventScroll: true });
        return;
      }
      frame = requestAnimationFrame(focusHeading);
    };
    frame = requestAnimationFrame(focusHeading);
    return () => cancelAnimationFrame(frame);
  }, [location.pathname]);

  // Escape closes the mobile menu and returns focus to the menu button.
  useEffect(() => {
    if (!menuOpen) return undefined;
    function onKeyDown(event) {
      if (event.key === 'Escape') {
        setMenuOpen(false);
        menuButtonRef.current?.focus();
      }
    }
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [menuOpen]);

  return (
    // Column layout: page content grows, so the footer sits at the bottom of the screen even on short pages.
    <div className="flex min-h-screen flex-col">
    {/* Positioned and full width: the Dashboard leaves fill this area, above the footer. */}
    <div ref={areaRef} className="relative flex-1">
    <div className="pm-container pb-16 pt-4 md:pt-6">
      <a
        href="#main"
        className="sr-only rounded-full bg-ink px-4 py-2 text-white focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50"
      >
        Skip to content
      </a>

      {USE_MOCK && (
        <p className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-ink/80">
          <SampleBadge>Sample mode</SampleBadge>
          Sign-in and data are simulated and stay in this browser.
        </p>
      )}

      <header className="relative rounded-[2rem] border border-ink/8 bg-white py-2 pl-5 pr-2">
        <div className="flex items-center justify-between gap-3">
          <Link to="/" className="inline-flex min-h-11 items-center text-2xl font-bold tracking-tight">
            PunarMulya
          </Link>

          <LiquidNav pathname={location.pathname} />

          <div className="flex items-center gap-2">
            <Button
              ref={menuButtonRef}
              variant="secondary"
              className="md:hidden"
              icon={menuOpen ? X : Menu}
              label={menuOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={menuOpen}
              aria-controls="mobile-nav"
              onClick={() => setMenuOpen((open) => !open)}
            />
            <AccountMenu />
          </div>
        </div>

        {menuOpen && (
          <nav id="mobile-nav" aria-label="Main" className="border-t border-ink/10 pb-2 pr-3 pt-2 md:hidden">
            <ul className="flex flex-col gap-1">
              {NAV_ITEMS.map((item) => (
                <li key={item.to}>
                  <NavLink
                    to={item.to}
                    end={item.end}
                    className={({ isActive }) =>
                      `block rounded-2xl px-3 py-2.5 text-lg ${isActive ? 'bg-sage font-medium text-forest' : 'text-ink hover:bg-ink/5'}`
                    }
                  >
                    {item.label}
                  </NavLink>
                </li>
              ))}
              <li>
                <NavLink
                  to="/profile"
                  className={({ isActive }) =>
                    `block rounded-2xl px-3 py-2.5 text-lg ${isActive ? 'bg-sage font-medium text-forest' : 'text-ink hover:bg-ink/5'}`
                  }
                >
                  Profile
                </NavLink>
              </li>
              <li>
                <button
                  type="button"
                  onClick={signOut}
                  className="flex w-full items-center gap-2 rounded-2xl px-3 py-2.5 text-left text-lg text-ink hover:bg-ink/5"
                >
                  <LogOut size={18} aria-hidden="true" /> Sign out
                </button>
              </li>
            </ul>
          </nav>
        )}
      </header>

      <main ref={mainRef} id="main" tabIndex={-1} className="mt-10 outline-none" data-pt={page.mode ?? undefined}>
        <Suspense fallback={<LoadingState label="Loading page" />}>
          <Outlet />
        </Suspense>
      </main>
    </div>
    {page.wave && (
      <PageWave key={page.wave.id} wave={page.wave} onDone={() => setPage((p) => ({ ...p, wave: null }))} />
    )}
    </div>

    <SiteFooter />
    </div>
  );
}

function SiteFooter() {
  const year = new Date().getFullYear();
  return (
    <footer className="pm-footer m-2 overflow-hidden rounded-[24px] text-ivory sm:m-3">
      <div className="pm-container grid gap-10 pt-12 sm:pt-16 md:grid-cols-2">
        <nav aria-label="Footer">
          <h2 className="text-sm text-ivory/80">Pages</h2>
          <ul className="mt-2 flex flex-col">
            {NAV_ITEMS.map((item) => (
              <li key={item.to}>
                <Link to={item.to} className="inline-flex min-h-11 items-center text-xl underline-offset-4 hover:underline">
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="md:text-right">
          <p className="text-2xl leading-snug sm:text-3xl">Giving E-Waste a Second Value</p>
          <p className="mt-3 text-ivory/85">Values are approximate estimates, not selling prices.</p>
          <p className="num mt-6 text-ivory/85">© {year} PunarMulya</p>
        </div>
      </div>

      <div className="mt-10 px-3 pb-1 sm:mt-14 sm:px-5">
        <p className="sr-only">PunarMulya</p>
        <Wordmark />
      </div>
    </footer>
  );
}

/**
 * The huge "PunarMulya" across the footer. Drawn as SVG text stretched to the
 * viewBox width, so it always fits the panel and is never clipped sideways.
 * Ivory fading into the gradient; rises into view the first time it is scrolled to.
 */
function Wordmark() {
  const ref = useRef(null);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || !('IntersectionObserver' in window)) {
      setInView(true);
      return undefined;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setInView(true);
          observer.disconnect();
        }
      },
      { threshold: 0.25 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <svg
      ref={ref}
      viewBox="0 0 1000 200"
      className={`pm-wordmark block h-auto w-full ${inView ? 'pm-wordmark--in' : ''}`}
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id="pm-wordmark-fade" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0.1" stopColor="#F4F1EA" stopOpacity="0.92" />
          <stop offset="0.6" stopColor="#F4F1EA" stopOpacity="0.32" />
          <stop offset="0.95" stopColor="#F4F1EA" stopOpacity="0" />
        </linearGradient>
      </defs>
      <text
        x="500"
        y="146"
        textAnchor="middle"
        textLength="990"
        lengthAdjust="spacingAndGlyphs"
        fontFamily="Alegreya, Georgia, serif"
        fontWeight="700"
        fontSize="192"
        fill="url(#pm-wordmark-fade)"
      >
        PunarMulya
      </text>
    </svg>
  );
}
