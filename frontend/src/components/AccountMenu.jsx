import { useEffect, useId, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { LogOut, UserRound } from 'lucide-react';
import { useAuth } from '../auth/AuthProvider';

/** Avatar button with the user's name, a Profile link and Sign out. */
export default function AccountMenu() {
  const { profile, signOut } = useAuth();
  const [open, setOpen] = useState(false);
  const rootRef = useRef(null);
  const buttonRef = useRef(null);
  const menuId = useId();
  const location = useLocation();
  const name = profile?.full_name ?? '';

  useEffect(() => setOpen(false), [location.pathname]);

  useEffect(() => {
    if (!open) return undefined;
    function onPointerDown(event) {
      if (!rootRef.current?.contains(event.target)) setOpen(false);
    }
    function onKeyDown(event) {
      if (event.key === 'Escape') {
        setOpen(false);
        buttonRef.current?.focus();
      }
    }
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  return (
    <div ref={rootRef} className="relative">
      <button
        ref={buttonRef}
        type="button"
        aria-label={`Account menu for ${name || 'you'}`}
        aria-expanded={open}
        aria-controls={menuId}
        onClick={() => setOpen((o) => !o)}
        className="grid size-11 place-items-center rounded-full bg-ink text-lg font-medium text-white transition-colors duration-150 hover:bg-forest"
      >
        <span aria-hidden="true">{name.charAt(0).toUpperCase() || '?'}</span>
      </button>

      {open && (
        <div
          id={menuId}
          className="absolute right-0 z-40 mt-2 w-64 rounded-3xl border border-ink/8 bg-white p-2 shadow-[0_8px_24px_rgba(28,30,26,0.05)]"
        >
          <div className="border-b border-ink/10 px-3 pb-3 pt-2">
            <p className="truncate font-medium">{name}</p>
            <p className="truncate text-sm text-muted">{profile?.email}</p>
          </div>
          <ul className="pt-1">
            <li>
              <Link to="/profile" className="flex items-center gap-3 rounded-2xl px-3 py-2.5 hover:bg-ink/5">
                <UserRound size={18} aria-hidden="true" /> Profile
              </Link>
            </li>
            <li>
              <button
                type="button"
                onClick={signOut}
                className="flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-left hover:bg-ink/5"
              >
                <LogOut size={18} aria-hidden="true" /> Sign out
              </button>
            </li>
          </ul>
        </div>
      )}
    </div>
  );
}
