import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { Menu, X } from 'lucide-react';

export const NAV_ITEMS = [
  { to: '/', label: 'Dashboard', end: true },
  { to: '/scan', label: 'Scan' },
  { to: '/inventory', label: 'Inventory' },
  { to: '/recyclers', label: 'Recyclers' },
  { to: '/history', label: 'History' },
];

function navClass({ isActive }) {
  return `rounded-full px-3 py-1.5 ${isActive ? 'bg-ink text-white' : 'text-muted hover:text-ink'}`;
}

// Placeholder until Phase 2 provides the signed-in profile.
const displayName = 'Aarav';

export default function Layout() {
  const [menuOpen, setMenuOpen] = useState(false);
  const location = useLocation();

  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname]);

  return (
    <div className="mx-auto max-w-6xl px-4 pb-16 pt-4 sm:px-6 md:pt-6 lg:px-8">
      <a
        href="#main"
        className="sr-only rounded-full bg-ink px-4 py-2 text-white focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50"
      >
        Skip to content
      </a>

      <header className="relative rounded-[2rem] bg-white py-2 pl-5 pr-2 shadow-[0_1px_0_rgba(28,30,26,0.06)]">
        <div className="flex items-center justify-between gap-3">
          <Link to="/" className="text-2xl font-bold tracking-tight">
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
            <button
              type="button"
              className="grid size-10 place-items-center rounded-full text-ink hover:bg-ink/5 md:hidden"
              aria-expanded={menuOpen}
              aria-controls="mobile-nav"
              aria-label={menuOpen ? 'Close menu' : 'Open menu'}
              onClick={() => setMenuOpen((open) => !open)}
            >
              {menuOpen ? <X size={22} /> : <Menu size={22} />}
            </button>
            <NavLink
              to="/profile"
              aria-label="Your profile"
              className={({ isActive }) =>
                `grid size-10 place-items-center rounded-full text-lg font-medium text-white ${isActive ? 'bg-forest' : 'bg-ink hover:bg-forest'}`
              }
            >
              <span aria-hidden="true">{displayName.charAt(0)}</span>
            </NavLink>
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
            </ul>
          </nav>
        )}
      </header>

      <main id="main" tabIndex={-1} className="mt-8 outline-none">
        <Outlet />
      </main>
    </div>
  );
}
