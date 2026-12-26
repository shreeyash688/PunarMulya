// axios adapter that answers /api/v1 requests in the browser for sample mode.
// Status codes and error "detail" values copy backend/app/api/v1/api.py.

import { AxiosError } from 'axios';
import { mockUserFromToken } from './auth';
import { loadDb, saveDb } from './db';
import { clone, nowIso } from './util';

class HttpError extends Error {
  constructor(status, detail) {
    super(typeof detail === 'string' ? detail : 'Request failed');
    this.status = status;
    this.detail = detail;
  }
}

const routes = [];

function route(method, path, handler) {
  const keys = [];
  const pattern = new RegExp(
    `^${path.replace(/:(\w+)/g, (_, key) => {
      keys.push(key);
      return '([^/]+)';
    })}$`,
  );
  routes.push({ method, pattern, keys, handler });
}

function requireField(body, field) {
  if (body?.[field] === undefined) {
    throw new HttpError(422, [{ loc: ['body', field], msg: 'Field required', type: 'missing' }]);
  }
}

// ---------------- AUTH / USERS ----------------

route('GET', '/auth/me', ({ user }) => ({
  message: 'Authentication successful',
  user: { id: user.id, email: user.email },
}));

route('GET', '/users/me', ({ user, db }) => {
  const profile = db.users[user.id];
  if (!profile) throw new HttpError(404, 'User profile not found');
  if (!profile.is_active) throw new HttpError(403, 'Your account is inactive');
  return profile;
});

route('POST', '/users/profile', ({ user, db, body }) => {
  requireField(body, 'full_name');
  const fullName = String(body.full_name).trim();
  if (!fullName) throw new HttpError(409, 'full_name cannot be empty');
  const email = user.email.trim().toLowerCase();
  const taken = db.users[user.id] || Object.values(db.users).some((u) => u.email === email);
  if (taken) throw new HttpError(409, 'User profile already exists');

  const profile = {
    id: user.id,
    full_name: fullName,
    email,
    role: 'user',
    is_active: true,
    created_at: nowIso(),
  };
  db.users[user.id] = profile;
  return [201, profile];
});

// ---------------- ADAPTER ----------------

function parseBody(data) {
  if (typeof data !== 'string' || !data) return data ?? null;
  try {
    return JSON.parse(data);
  } catch {
    return data;
  }
}

function respond(config, status, data) {
  const response = { data: clone(data), status, statusText: String(status), headers: {}, config, request: {} };
  if (status >= 400) {
    throw new AxiosError(
      `Request failed with status code ${status}`,
      status >= 500 ? AxiosError.ERR_BAD_RESPONSE : AxiosError.ERR_BAD_REQUEST,
      config,
      {},
      response,
    );
  }
  return response;
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export async function mockAdapter(config) {
  await sleep(250 + Math.random() * 300);

  const method = (config.method ?? 'get').toUpperCase();
  const url = new URL(config.url, 'http://mock.local');
  const path = url.pathname;
  const query = Object.fromEntries(url.searchParams);
  Object.assign(query, config.params ?? {});

  const authHeader = config.headers?.Authorization ?? '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : '';
  const user = token ? mockUserFromToken(token) : null;
  if (!user) {
    return respond(config, 401, { detail: token ? 'Invalid or expired authentication token' : 'Authentication token is missing' });
  }

  for (const r of routes) {
    if (r.method !== method) continue;
    const match = path.match(r.pattern);
    if (!match) continue;
    const params = Object.fromEntries(r.keys.map((key, i) => [key, decodeURIComponent(match[i + 1])]));
    const db = loadDb();
    try {
      const result = await r.handler({ user, db, params, query, body: parseBody(config.data), config });
      saveDb(db);
      const [status, data] = Array.isArray(result) && typeof result[0] === 'number' ? result : [200, result];
      return respond(config, status, data);
    } catch (error) {
      if (error instanceof HttpError) return respond(config, error.status, { detail: error.detail });
      console.error('[mock api]', error);
      return respond(config, 500, { detail: 'Mock server error' });
    }
  }

  return respond(config, 404, { detail: 'Not Found' });
}
