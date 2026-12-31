import axios from 'axios';
import { USE_MOCK } from './config';
import { authClient } from '../auth/authClient';

// Keep trailing slashes where the backend defines them: /devices/, /scans/,
// /recyclers/, /recycling-records/. FastAPI would otherwise answer with a redirect.
export const api = axios.create({
  baseURL: '/api/v1',
  timeout: 30000,
  // Sample mode: the simulated backend is only downloaded in sample mode.
  ...(USE_MOCK ? { adapter: (config) => import('../mock/adapter').then((m) => m.mockAdapter(config)) } : {}),
});

api.interceptors.request.use(async (config) => {
  const token = await authClient?.getAccessToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Short-lived cache for list requests that several pages and dialogs make.
// Identical requests made while one is in flight share it; a successful
// answer is reused for CACHE_MS. Any save, edit or delete clears it, so a
// change is always visible straight away.
const CACHE_MS = 30000;
const cache = new Map();

export function clearApiCache() {
  cache.clear();
}

export function cachedGet(url) {
  const hit = cache.get(url);
  if (hit && (hit.pending || Date.now() - hit.at < CACHE_MS)) return hit.promise;
  const entry = { pending: true, at: 0, promise: null };
  entry.promise = api.get(url).then(
    (response) => {
      entry.pending = false;
      entry.at = Date.now();
      return response;
    },
    (error) => {
      if (cache.get(url) === entry) cache.delete(url); // never keep a failure
      throw error;
    },
  );
  cache.set(url, entry);
  return entry.promise;
}

api.interceptors.request.use((config) => {
  if ((config.method ?? 'get').toLowerCase() !== 'get') clearApiCache();
  return config;
});

// A rejected token means the session is over: sign out so the guards send the user to /login.
api.interceptors.response.use(
  (response) => {
    // Clear again once a change has landed, in case a list was fetched while it was saving.
    if ((response.config?.method ?? 'get').toLowerCase() !== 'get') clearApiCache();
    return response;
  },
  async (error) => {
    if ((error.config?.method ?? 'get').toLowerCase() !== 'get') clearApiCache();
    if (error.response?.status === 401 && error.config?.headers?.Authorization) {
      try {
        await authClient?.signOut();
      } catch {
        // Already signed out.
      }
    }
    return Promise.reject(error);
  },
);

/** Turn an axios error into one sentence for the user. */
export function apiErrorMessage(error, fallback = 'Something went wrong. Please try again.') {
  if (!error?.response) {
    if (error?.code === 'ECONNABORTED') return 'The server took too long to respond. Please try again.';
    return 'Could not reach the server. Check your connection and that the backend is running.';
  }
  const { status, data } = error.response;
  const detail = data?.detail;
  if (status === 401) return 'Your session has ended. Please sign in again.';
  if (typeof detail === 'string' && detail) return detail;
  if (Array.isArray(detail) && detail.length) {
    return detail.map((d) => d.msg).filter(Boolean).join('. ') || fallback;
  }
  if (status >= 500) return 'The server ran into a problem. If you are running locally, check that the backend is started.';
  return fallback;
}
