// Simulated sign-in for sample mode. Any email and password are accepted.
// Passwords are never stored; only the email, a generated id and the name.

import { uuid } from './util';

const SESSION_KEY = 'punarmulya.mock.session';
const ACCOUNTS_KEY = 'punarmulya.mock.accounts';
const listeners = new Set();

function readJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function readSession() {
  return readJson(SESSION_KEY, null);
}

function writeSession(session) {
  if (session) localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  else localStorage.removeItem(SESSION_KEY);
  listeners.forEach((listener) => listener(session));
}

function accountFor(email, fullName) {
  const accounts = readJson(ACCOUNTS_KEY, {});
  const key = email.trim().toLowerCase();
  const account = accounts[key] ?? { id: uuid(), email: key, full_name: '' };
  if (fullName) account.full_name = fullName.trim();
  accounts[key] = account;
  localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts));
  return account;
}

function sessionFor(account) {
  return {
    access_token: `mock-${account.id}`,
    user: { id: account.id, email: account.email, user_metadata: { full_name: account.full_name } },
  };
}

function requireCredentials(email, password) {
  if (!email?.trim() || !password) throw new Error('Enter your email and password.');
}

export const mockAuthClient = {
  async getSession() {
    return readSession();
  },
  onChange(callback) {
    listeners.add(callback);
    return () => listeners.delete(callback);
  },
  async signIn({ email, password }) {
    requireCredentials(email, password);
    const session = sessionFor(accountFor(email));
    writeSession(session);
    return session;
  },
  async signUp({ email, password, fullName }) {
    requireCredentials(email, password);
    const session = sessionFor(accountFor(email, fullName));
    writeSession(session);
    return { session, needsConfirmation: false };
  },
  async signOut() {
    writeSession(null);
  },
  async getAccessToken() {
    return readSession()?.access_token ?? null;
  },
};

/** Used by the mock API to identify the caller from the Bearer token. */
export function mockUserFromToken(token) {
  const session = readSession();
  if (!session || session.access_token !== token) return null;
  return session.user;
}
