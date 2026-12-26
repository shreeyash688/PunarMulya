const env = import.meta.env;

/** Sample mode: sign-in and every API call are simulated in the browser. */
export const USE_MOCK = env.VITE_USE_MOCK === 'true';

export const SUPABASE_URL = (env.VITE_SUPABASE_URL ?? '').trim();
export const SUPABASE_ANON_KEY = (env.VITE_SUPABASE_ANON_KEY ?? '').trim();

/** Refuse secret keys: anything prefixed VITE_ ends up in the public bundle. */
function isSecretKey(key) {
  if (key.startsWith('sb_secret_')) return true;
  const part = key.split('.')[1];
  if (!part) return false;
  try {
    const payload = JSON.parse(atob(part.replace(/-/g, '+').replace(/_/g, '/')));
    return payload?.role === 'service_role';
  } catch {
    return false;
  }
}

function findConfigError() {
  if (USE_MOCK) return null;
  if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
    return 'Sign-in is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to frontend/.env, or set VITE_USE_MOCK=true for sample mode.';
  }
  if (isSecretKey(SUPABASE_ANON_KEY)) {
    return 'VITE_SUPABASE_ANON_KEY is a service_role (secret) key. Replace it with the anon public key; the secret key must never be used in the browser.';
  }
  return null;
}

export const CONFIG_ERROR = findConfigError();
