// One sign-in interface for both modes:
// getSession, onChange, signIn, signUp, signOut, getAccessToken.

import { createClient } from '@supabase/supabase-js';
import { CONFIG_ERROR, SUPABASE_ANON_KEY, SUPABASE_URL, USE_MOCK } from '../lib/config';
import { mockAuthClient } from '../mock/auth';

function createSupabaseAuthClient() {
  const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: { persistSession: true, autoRefreshToken: true },
  });

  return {
    async getSession() {
      const { data, error } = await supabase.auth.getSession();
      if (error) throw error;
      return data.session;
    },
    onChange(callback) {
      // Keep this callback synchronous: Supabase warns against awaiting its own calls here.
      const { data } = supabase.auth.onAuthStateChange((_event, session) => callback(session));
      return () => data.subscription.unsubscribe();
    },
    async signIn({ email, password }) {
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw error;
      return data.session;
    },
    async signUp({ email, password, fullName }) {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: { full_name: fullName },
          emailRedirectTo: `${window.location.origin}/login`,
        },
      });
      if (error) throw error;
      // With email confirmation on, Supabase returns a user but no session.
      return { session: data.session, needsConfirmation: !data.session };
    },
    async signOut() {
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
    },
    async getAccessToken() {
      const { data } = await supabase.auth.getSession();
      return data.session?.access_token ?? null;
    },
  };
}

/** null when sign-in is misconfigured; CONFIG_ERROR then explains why. */
export const authClient = USE_MOCK ? mockAuthClient : CONFIG_ERROR ? null : createSupabaseAuthClient();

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
