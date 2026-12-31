import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { authClient } from './authClient';
import { api, apiErrorMessage, clearApiCache } from '../lib/api';

const AuthContext = createContext(null);

const PROFILE_IDLE = { status: 'idle', profile: null, error: null };

/**
 * session: the signed-in session or null.
 * profileStatus: idle | loading | ready | missing (404, must create) | inactive (403) | error.
 */
export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [authReady, setAuthReady] = useState(!authClient);
  const [profileState, setProfileState] = useState(PROFILE_IDLE);
  const requestId = useRef(0);

  useEffect(() => {
    if (!authClient) return undefined;
    let active = true;
    const unsubscribe = authClient.onChange((next) => {
      if (active) setSession(next ?? null);
    });
    authClient
      .getSession()
      .then((current) => active && setSession(current ?? null))
      .catch(() => active && setSession(null))
      .finally(() => active && setAuthReady(true));
    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  const userId = session?.user?.id ?? null;

  const loadProfile = useCallback(async () => {
    const id = ++requestId.current;
    setProfileState({ status: 'loading', profile: null, error: null });
    try {
      const { data } = await api.get('/users/me');
      if (id === requestId.current) setProfileState({ status: 'ready', profile: data, error: null });
    } catch (error) {
      if (id !== requestId.current) return;
      const status = error.response?.status;
      if (status === 404) setProfileState({ status: 'missing', profile: null, error: null });
      else if (status === 403) setProfileState({ status: 'inactive', profile: null, error: null });
      else if (status === 401) setProfileState(PROFILE_IDLE); // the api client signs out
      else setProfileState({ status: 'error', profile: null, error: apiErrorMessage(error, 'Could not load your profile.') });
    }
  }, []);

  useEffect(() => {
    clearApiCache(); // never show one account's cached lists to another
    if (!userId) {
      requestId.current += 1;
      setProfileState(PROFILE_IDLE);
      return;
    }
    loadProfile();
  }, [userId, loadProfile]);

  const createProfile = useCallback(
    async (fullName) => {
      try {
        const { data } = await api.post('/users/profile', { full_name: fullName });
        requestId.current += 1;
        setProfileState({ status: 'ready', profile: data, error: null });
        return data;
      } catch (error) {
        if (error.response?.status === 409) {
          // The profile may already exist (e.g. created in another tab). Check before failing.
          try {
            const { data } = await api.get('/users/me');
            requestId.current += 1;
            setProfileState({ status: 'ready', profile: data, error: null });
            return data;
          } catch {
            // Fall through to the original message.
          }
        }
        throw new Error(apiErrorMessage(error, 'Could not create your profile.'));
      }
    },
    [],
  );

  const signOut = useCallback(async () => {
    try {
      await authClient?.signOut();
    } finally {
      setSession(null);
    }
  }, []);

  const value = useMemo(
    () => ({
      authReady,
      session,
      user: session?.user ?? null,
      profile: profileState.profile,
      profileStatus: profileState.status,
      profileError: profileState.error,
      reloadProfile: loadProfile,
      createProfile,
      signIn: (credentials) => authClient.signIn(credentials),
      signUp: (details) => authClient.signUp(details),
      signOut,
    }),
    [authReady, session, profileState, loadProfile, createProfile, signOut],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside <AuthProvider>');
  return context;
}
