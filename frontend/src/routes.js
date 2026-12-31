// Each page is its own download, fetched the first time it is opened.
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

export const pages = Object.fromEntries(Object.entries(loaders).map(([name, load]) => [name, lazy(load)]));

/**
 * Once the browser is idle, fetch the pages in the main menu so moving
 * between them is instant. Skipped when the user has asked to save data.
 */
export function preloadMainPages() {
  if (navigator.connection?.saveData) return undefined;
  const run = () => ['Scan', 'Inventory', 'Recyclers', 'History', 'Dashboard'].forEach((name) => loaders[name]().catch(() => {}));
  if ('requestIdleCallback' in window) {
    const id = requestIdleCallback(run, { timeout: 4000 });
    return () => cancelIdleCallback(id);
  }
  const id = setTimeout(run, 2000);
  return () => clearTimeout(id);
}
