// axios adapter that answers /api/v1 requests in the browser for sample mode.
// Status codes and error "detail" values copy backend/app/api/v1/api.py.

import { AxiosError } from 'axios';
import { mockUserFromToken } from './auth';
import { loadDb, saveDb } from './db';
import { clone, nowIso, uuid } from './util';
import { estimateFromDetections, sampleDetections } from './estimation';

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

// ---------------- DEVICES ----------------

const DEVICE_FIELDS = ['device_name', 'category', 'brand', 'model', 'condition', 'estimated_weight'];
const REQUIRED_DEVICE_FIELDS = ['device_name', 'category', 'condition'];

function cleanDevice(body, prefix) {
  REQUIRED_DEVICE_FIELDS.forEach((field) => requireField(body, field));
  const out = {};
  for (const field of DEVICE_FIELDS) {
    if (body[field] !== undefined) out[field] = body[field];
  }
  for (const field of REQUIRED_DEVICE_FIELDS) {
    const value = typeof out[field] === 'string' ? out[field].trim() : '';
    if (!value) throw new HttpError(400, `${field} ${prefix}`);
    out[field] = value;
  }
  if (out.estimated_weight !== undefined && out.estimated_weight !== null && out.estimated_weight < 0) {
    throw new HttpError(400, 'estimated_weight cannot be negative');
  }
  return out;
}

function findDevice(db, user, id) {
  return db.devices.find((d) => d.id === id && d.user_id === user.id) ?? null;
}

function findScan(db, user, id) {
  const scan = db.scans.find((s) => s.id === id);
  return scan && findDevice(db, user, scan.device_id) ? scan : null;
}

const newestFirst = (key) => (a, b) => (a[key] < b[key] ? 1 : a[key] > b[key] ? -1 : 0);

route('POST', '/devices/', ({ user, db, body }) => {
  const fields = cleanDevice(body ?? {}, 'is required and cannot be empty');
  const device = {
    id: uuid(),
    user_id: user.id,
    device_name: fields.device_name,
    category: fields.category,
    brand: fields.brand ?? null,
    model: fields.model ?? null,
    condition: fields.condition,
    estimated_weight: fields.estimated_weight ?? null,
    status: 'registered',
    created_at: nowIso(),
  };
  db.devices.push(device);
  return [201, device];
});

route('GET', '/devices/', ({ user, db }) =>
  db.devices.filter((d) => d.user_id === user.id).sort(newestFirst('created_at')),
);

route('GET', '/devices/:id', ({ user, db, params }) => {
  const device = findDevice(db, user, params.id);
  if (!device) throw new HttpError(404, 'Device not found');
  return device;
});

route('PUT', '/devices/:id', ({ user, db, params, body }) => {
  const fields = cleanDevice(body ?? {}, 'cannot be empty');
  const device = findDevice(db, user, params.id);
  if (!device) throw new HttpError(404, 'Device not found');
  Object.assign(device, fields);
  return device;
});

route('DELETE', '/devices/:id', ({ user, db, params }) => {
  const device = findDevice(db, user, params.id);
  if (!device) throw new HttpError(404, 'Device not found');
  const inUse =
    db.scans.some((s) => s.device_id === device.id) ||
    (db.records ?? []).some((r) => r.device_id === device.id);
  if (inUse) throw new HttpError(409, 'Cannot delete device with existing scans or recycling records');
  db.devices = db.devices.filter((d) => d.id !== device.id);
  return { message: 'Device deleted successfully' };
});

// ---------------- SCANS ----------------

route('POST', '/scans/', ({ user, db, body }) => {
  requireField(body, 'device_id');
  if (!findDevice(db, user, body.device_id)) throw new HttpError(404, 'Device not found');
  const scan = {
    id: uuid(),
    device_id: body.device_id,
    scan_status: 'pending',
    model_version: null,
    detection_results: null,
    error_message: null,
    scanned_at: nowIso(),
  };
  db.scans.push(scan);
  return [201, scan];
});

route('GET', '/scans/', ({ user, db }) => {
  const mine = new Set(db.devices.filter((d) => d.user_id === user.id).map((d) => d.id));
  return db.scans.filter((s) => mine.has(s.device_id)).sort(newestFirst('scanned_at'));
});

route('GET', '/scans/:id', ({ user, db, params }) => {
  const scan = findScan(db, user, params.id);
  if (!scan) throw new HttpError(404, 'Scan not found');
  return scan;
});

const MAX_IMAGE_BYTES = 10 * 1024 * 1024;
const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

route('POST', '/scans/:id/analyze', ({ user, db, params, body }) => {
  const scan = findScan(db, user, params.id);
  if (!scan) throw new HttpError(404, 'Scan not found');

  const image = typeof FormData !== 'undefined' && body instanceof FormData ? body.get('image') : null;
  if (!image || typeof image === 'string') {
    throw new HttpError(422, [{ loc: ['body', 'image'], msg: 'Field required', type: 'missing' }]);
  }
  // Same checks, order and messages as validate_and_save_image / mark_scan_processing.
  if (image.size > MAX_IMAGE_BYTES) throw new HttpError(400, 'Image size must not exceed 10 MB');
  if (!IMAGE_TYPES.includes(image.type)) throw new HttpError(400, 'Only JPEG, PNG and WEBP images are allowed');
  if (scan.scan_status !== 'pending') {
    throw new HttpError(400, `Cannot start processing for scan with status '${scan.scan_status}'`);
  }

  const device = findDevice(db, user, scan.device_id);
  const detections = sampleDetections(device?.category);
  scan.scan_status = 'completed';
  scan.detection_results = detections;
  scan.model_version = 'sample-data';
  scan.error_message = null;

  const { quantityResult, estimates, unsupported } = estimateFromDetections(detections);
  const saved = estimates.map((e) => ({ id: uuid(), scan_id: scan.id, ...e, created_at: nowIso() }));
  db.estimates.push(...saved);

  return {
    message: 'Image analysis and material estimation completed successfully',
    scan,
    material_estimation: {
      scan_id: scan.id,
      estimated_materials: quantityResult.estimated_materials,
      saved_estimates: saved,
      unsupported_materials: unsupported,
      total_component_weight_grams: quantityResult.total_component_weight_grams,
      estimate_method: quantityResult.estimate_method,
      is_approximate: true,
      note: quantityResult.note,
    },
  };
});

// ---------------- MATERIAL ESTIMATES ----------------

route('GET', '/material-estimates/scan/:id', ({ user, db, params }) => {
  if (!findScan(db, user, params.id)) throw new HttpError(404, 'Scan not found');
  return db.estimates.filter((e) => e.scan_id === params.id);
});

route('GET', '/material-estimates/:id', ({ user, db, params }) => {
  const estimate = db.estimates.find((e) => e.id === params.id);
  if (!estimate || !findScan(db, user, estimate.scan_id)) throw new HttpError(404, 'Material estimate not found');
  return estimate;
});

// ---------------- RECYCLERS ----------------

const byName = (a, b) => a.name.localeCompare(b.name);

// RecyclerResponse has no owner_id, so it is never sent back.
const publicRecycler = ({ owner_id: _owner, ...recycler }) => recycler;

route('GET', '/recyclers/', ({ db }) => db.recyclers.filter((r) => r.is_verified).sort(byName).map(publicRecycler));

route('GET', '/recyclers/search', ({ db, query }) => {
  if (query.city === undefined) {
    throw new HttpError(422, [{ loc: ['query', 'city'], msg: 'Field required', type: 'missing' }]);
  }
  const city = String(query.city).trim().toLowerCase();
  if (!city) return [];
  return db.recyclers
    .filter((r) => r.is_verified && r.city.toLowerCase().includes(city))
    .sort(byName)
    .map(publicRecycler);
});

// Registered before /recyclers/:id, in the same order as the backend.
route('GET', '/recyclers/my-shop', ({ user, db }) => {
  const shop = db.recyclers
    .filter((r) => r.owner_id === user.id)
    .sort((a, b) => (a.created_at < b.created_at ? 1 : -1))[0];
  if (!shop) throw new HttpError(404, 'You have not registered a shop yet');
  return publicRecycler(shop);
});

route('GET', '/recyclers/:id', ({ db, params }) => {
  const recycler = db.recyclers.find((r) => r.id === params.id && r.is_verified);
  if (!recycler) throw new HttpError(404, 'Recycler not found');
  return publicRecycler(recycler);
});

// Same rules as register_shop_for_user: active profile required, four text fields
// must not be blank, and the shop always starts unverified.
route('POST', '/recyclers/register-shop', ({ user, db, body }) => {
  for (const field of ['name', 'address', 'city', 'state']) requireField(body, field);
  if (body.email != null && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(body.email)) {
    throw new HttpError(422, [
      { loc: ['body', 'email'], msg: 'value is not a valid email address: An email address must have an @-sign.', type: 'value_error' },
    ]);
  }
  const profile = db.users[user.id];
  if (!profile || !profile.is_active) throw new HttpError(403, 'Active user account required');
  for (const field of ['name', 'address', 'city', 'state']) {
    if (typeof body[field] !== 'string' || !body[field].trim()) {
      throw new HttpError(400, `${field} is required and cannot be empty`);
    }
  }
  const shop = {
    id: uuid(),
    owner_id: user.id,
    name: body.name.trim(),
    address: body.address.trim(),
    city: body.city.trim(),
    state: body.state.trim(),
    pincode: body.pincode ?? null,
    contact_number: body.contact_number ?? null,
    email: body.email ?? null,
    latitude: body.latitude ?? null,
    longitude: body.longitude ?? null,
    is_verified: false,
    created_at: nowIso(),
  };
  db.recyclers.push(shop);
  return [201, publicRecycler(shop)];
});

// ---------------- RECYCLING RECORDS ----------------

route('POST', '/recycling-records/', ({ user, db, body }) => {
  requireField(body, 'device_id');
  requireField(body, 'recycler_id');
  const device = findDevice(db, user, body.device_id);
  if (!device) throw new HttpError(404, 'Device not found');
  const recycler = db.recyclers.find((r) => r.id === body.recycler_id && r.is_verified);
  if (!recycler) throw new HttpError(400, 'Selected recycler does not exist or is not verified');
  const record = {
    id: uuid(),
    device_id: device.id,
    recycler_id: recycler.id,
    recycling_status: 'pending',
    handover_date: body.handover_date ?? null,
    certificate_url: null,
    notes: body.notes ?? null,
    created_at: nowIso(),
  };
  db.records.push(record);
  return [201, record];
});

route('GET', '/recycling-records/device/:id', ({ user, db, params }) =>
  db.records
    .filter((r) => r.device_id === params.id && findDevice(db, user, r.device_id))
    .sort(newestFirst('created_at')),
);

route('GET', '/recycling-records/:id', ({ user, db, params }) => {
  const record = db.records.find((r) => r.id === params.id && findDevice(db, user, r.device_id));
  if (!record) throw new HttpError(404, 'Recycling record not found');
  return record;
});

route('PATCH', '/recycling-records/:id/status', () => {
  // Ordinary users can never change status (admin or recycler role only).
  throw new HttpError(403, 'Only authorised administrators or verified recyclers can update recycling status');
});

// ---------------- DASHBOARD ----------------

// Same fields and sums as dashboard_service.get_dashboard_summary.
route('GET', '/dashboard/summary', ({ user, db }) => {
  const deviceIds = new Set(db.devices.filter((d) => d.user_id === user.id).map((d) => d.id));
  const scans = db.scans.filter((s) => deviceIds.has(s.device_id));
  const scanIds = new Set(scans.map((s) => s.id));
  const records = db.records.filter((r) => deviceIds.has(r.device_id));
  const countBy = (list, key) => list.reduce((acc, item) => ({ ...acc, [item[key]]: (acc[item[key]] ?? 0) + 1 }), {});
  return {
    total_devices: deviceIds.size,
    total_scans: scans.length,
    scan_summary: countBy(scans, 'scan_status'),
    total_material_value: db.estimates
      .filter((e) => scanIds.has(e.scan_id))
      .reduce((sum, e) => sum + (Number(e.estimated_value) || 0), 0),
    total_recycling_records: records.length,
    recycling_summary: countBy(records, 'recycling_status'),
  };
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
