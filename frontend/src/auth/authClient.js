// One sign-in interface for both modes:
// getSession, onChange, signIn, signUp, signOut, getAccessToken.

import { CONFIG_ERROR, USE_MOCK } from '../lib/config';

// Only the client for the current mode is downloaded: Supabase in a real
// build, the simulated sign-in in sample mode.
const loadClient = USE_MOCK
  ? () => import('../mock/auth').then((m) => m.mockAuthClient)
  : () => import('./supabaseClient').then((m) => m.createSupabaseAuthClient());

let clientPromise = null;
// A failed download (e.g. offline) is not remembered, so the next call tries again.
const client = () =>
  (clientPromise ??= loadClient().catch((error) => {
    clientPromise = null;
    throw error;
  }));

function createLazyAuthClient() {
  return {
    getSession: async () => (await client()).getSession(),
    onChange(callback) {
      let unsubscribe = null;
      let cancelled = false;
      client().then((c) => {
        if (!cancelled) unsubscribe = c.onChange(callback);
      });
      return () => {
        cancelled = true;
        unsubscribe?.();
      };
    },
    signIn: async (credentials) => (await client()).signIn(credentials),
    signUp: async (details) => (await client()).signUp(details),
    signOut: async () => (await client()).signOut(),
    getAccessToken: async () => (await client()).getAccessToken(),
  };
}

/** null when sign-in is misconfigured; CONFIG_ERROR then explains why. */
export const authClient = CONFIG_ERROR ? null : createLazyAuthClient();

// Start downloading the client straight away: the app needs the session before showing any page.
if (authClient) client().catch(() => {});

export function authErrorMessage(error) {
  const message = error?.message ?? '';
  if (/invalid login credentials/i.test(message)) return 'Email or password is incorrect.';
  if (/email not confirmed/i.test(message)) return 'Please confirm your email first. Check your inbox for the link we sent.';
  if (/already registered|already exists/i.test(message)) return 'An account with this email already exists. Try signing in instead.';
  if (/password should be at least/i.test(message)) return 'Password must be at least 6 characters.';
  if (/rate limit/i.test(message)) return 'Too many attempts. Please wait a minute and try again.';
  if (/failed to fetch|network/i.test(message)) return 'Could not reach the sign-in service. Check your internet connection.';
  return message || 'Sign-in failed. Please try again.';
}
