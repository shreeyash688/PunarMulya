import { Suspense, useEffect, useRef, useState } from 'react';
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

function navClass({ isActive }) {
  return `inline-flex min-h-11 items-center rounded-full px-4 transition-colors duration-150 ${
    isActive ? 'bg-ink text-white' : 'text-muted hover:bg-ink/5 hover:text-ink'
  }`;
}

export default function Layout() {
  const [menuOpen, setMenuOpen] = useState(false);
  const { signOut } = useAuth();
  const location = useLocation();
  const menuButtonRef = useRef(null);
  const firstRender = useRef(true);

  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => preloadMainPages(), []);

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
    <div className="relative flex-1">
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

          <nav aria-label="Main" className="hidden md:block">
            <ul className="flex items-center gap-1">
              {NAV_ITEMS.map((item) => (
                <li key={item.to}>
                  <NavLink to={item.to} end={item.end} className={navClass}>
                    {item.label}
                  </NavLink>
                </li>
              ))}
            </ul>
          </nav>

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

      <main id="main" tabIndex={-1} className="mt-10 outline-none">
        <Suspense fallback={<LoadingState label="Loading page" />}>
          <Outlet />
        </Suspense>
      </main>
    </div>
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
