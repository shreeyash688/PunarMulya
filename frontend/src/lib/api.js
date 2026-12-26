import axios from 'axios';
import { USE_MOCK } from './config';
import { authClient } from '../auth/authClient';
import { mockAdapter } from '../mock/adapter';

// Keep trailing slashes where the backend defines them: /devices/, /scans/,
// /recyclers/, /recycling-records/. FastAPI would otherwise answer with a redirect.
export const api = axios.create({
  baseURL: '/api/v1',
  timeout: 30000,
  ...(USE_MOCK ? { adapter: mockAdapter } : {}),
});

api.interceptors.request.use(async (config) => {
  const token = await authClient?.getAccessToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// A rejected token means the session is over: sign out so the guards send the user to /login.
api.interceptors.response.use(
  (response) => response,
  async (error) => {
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
