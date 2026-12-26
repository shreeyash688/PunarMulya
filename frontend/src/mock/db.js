// Sample-mode "database" kept in localStorage. Shapes match the backend's response schemas.

const DB_KEY = 'punarmulya.mock.db';

function emptyDb() {
  return {
    users: {}, // id -> UserResponse
    devices: [], // DeviceResponse
    scans: [], // ScanResponse
    estimates: [], // MaterialEstimateResponse
  };
}

export function loadDb() {
  try {
    const raw = localStorage.getItem(DB_KEY);
    // Merge so tables added in later phases appear in older saved data.
    return raw ? { ...emptyDb(), ...JSON.parse(raw) } : emptyDb();
  } catch {
    return emptyDb();
  }
}

export function saveDb(db) {
  localStorage.setItem(DB_KEY, JSON.stringify(db));
}
