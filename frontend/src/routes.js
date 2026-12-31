// Each page is its own download, fetched the first time it is opened (or earlier, see preloadPath).
import { lazy } from 'react';

const loaders = {
  Dashboard: () => import('./pages/Dashboard.jsx'),
  Login: () => import('./pages/Login.jsx'),
  Register: () => import('./pages/Register.jsx'),
  ProfileSetup: () => import('./pages/ProfileSetup.jsx'),
  Scan: () => import('./pages/Scan.jsx'),
  ScanResult: () => import('./pages/ScanResult.jsx'),
  Inventory: () => import('./pages/Inventory.jsx'),
  Recyclers: () => import('./pages/Recyclers.jsx'),
  History: () => import('./pages/History.jsx'),
  Profile: () => import('./pages/Profile.jsx'),
  Shop: () => import('./pages/Shop.jsx'),
  NotFound: () => import('./pages/NotFound.jsx'),
};

// Pages that have finished downloading.
const modules = {};
const pending = {};

function load(name) {
  pending[name] ??= loaders[name]().then(
    (module) => (modules[name] = module),
    (error) => {
      delete pending[name]; // allow a retry, e.g. after the connection comes back
      throw error;
    },
  );
  return pending[name];
}

// A page that is already downloaded is handed to React straight away (a thenable that calls back at once),
// so React does not show the loading fallback for a frame. This keeps page transitions free of spinners.
export const pages = Object.fromEntries(
  Object.keys(loaders).map((name) => [
    name,
    lazy(() => (modules[name] ? { then: (resolve) => resolve(modules[name]) } : load(name))),
  ]),
);

/** The page component a path opens (inside the signed-in layout). */
export function pageForPath(pathname) {
  if (pathname === '/') return 'Dashboard';
  const first = pathname.split('/')[1];
  return (
    { scan: 'Scan', scans: 'ScanResult', inventory: 'Inventory', recyclers: 'Recyclers', history: 'History', profile: 'Profile', shop: 'Shop' }[first] ??
    'NotFound'
  );
}

/** Download the page a path opens. Resolves when it is ready; never rejects. */
export function preloadPath(pathname) {
  const name = pageForPath(pathname);
  return modules[name] ? Promise.resolve() : load(name).then(
    () => {},
    () => {},
  );
}

/**
 * Once the browser is idle, fetch the pages in the main menu so moving
 * between them is instant. Skipped when the user has asked to save data.
 */
export function preloadMainPages() {
  if (navigator.connection?.saveData) return undefined;
  const run = () =>
    ['Scan', 'Inventory', 'Recyclers', 'History', 'Dashboard', 'ScanResult'].forEach((name) => load(name).catch(() => {}));
  if ('requestIdleCallback' in window) {
    const id = requestIdleCallback(run, { timeout: 4000 });
    return () => cancelIdleCallback(id);
  }
  const id = setTimeout(run, 2000);
  return () => clearTimeout(id);
}
