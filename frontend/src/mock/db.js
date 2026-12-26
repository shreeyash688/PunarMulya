// Sample-mode "database" kept in localStorage. Shapes match the backend's response schemas.

const DB_KEY = 'punarmulya.mock.db';

// Placeholder recyclers for sample mode only. Names, phone numbers and emails are
// deliberately fake so they can't be mistaken for real businesses.
const SEED_RECYCLERS = [
  {
    id: '6f1c3c2e-5a10-4c0e-9a11-000000000001',
    name: 'Sample Recycler, Pune North',
    address: 'Plot 12, Industrial Area Phase 2',
    city: 'Pune',
    state: 'Maharashtra',
    pincode: '411019',
    contact_number: '+91 00000 00001',
    email: 'pune.north@example.com',
    latitude: 18.6298,
    longitude: 73.7997,
    is_verified: true,
  },
  {
    id: '6f1c3c2e-5a10-4c0e-9a11-000000000002',
    name: 'Sample Collection Point, Pune Camp',
    address: 'Shop 3, Market Street',
    city: 'Pune',
    state: 'Maharashtra',
    pincode: '411001',
    contact_number: null,
    email: null,
    latitude: null,
    longitude: null,
    is_verified: true,
  },
  {
    id: '6f1c3c2e-5a10-4c0e-9a11-000000000003',
    name: 'Sample Recycler, Mumbai East',
    address: 'Unit 4, MIDC Road',
    city: 'Mumbai',
    state: 'Maharashtra',
    pincode: '400093',
    contact_number: '+91 00000 00003',
    email: 'mumbai.east@example.com',
    latitude: 19.1197,
    longitude: 72.868,
    is_verified: true,
  },
  {
    id: '6f1c3c2e-5a10-4c0e-9a11-000000000004',
    name: 'Sample Recycler, Ahmedabad West',
    address: '45 Ring Road',
    city: 'Ahmedabad',
    state: 'Gujarat',
    pincode: '380015',
    contact_number: '+91 00000 00004',
    email: null,
    latitude: 23.03,
    longitude: 72.53,
    is_verified: true,
  },
  {
    id: '6f1c3c2e-5a10-4c0e-9a11-000000000005',
    name: 'Sample Recycler, Bengaluru South',
    address: '22 Hosur Road',
    city: 'Bengaluru',
    state: 'Karnataka',
    pincode: '560068',
    contact_number: null,
    email: 'bengaluru.south@example.com',
    latitude: 12.9,
    longitude: 77.62,
    is_verified: true,
  },
  {
    // Not verified: the API must never return this one to users.
    id: '6f1c3c2e-5a10-4c0e-9a11-000000000006',
    name: 'Sample Unverified Dealer, Delhi',
    address: '9 Old Market',
    city: 'Delhi',
    state: 'Delhi',
    pincode: '110006',
    contact_number: null,
    email: null,
    latitude: 28.65,
    longitude: 77.23,
    is_verified: false,
  },
].map((r) => ({ ...r, created_at: '2026-12-01T09:00:00.000Z' }));

function emptyDb() {
  return {
    users: {}, // id -> UserResponse
    devices: [], // DeviceResponse
    scans: [], // ScanResponse
    estimates: [], // MaterialEstimateResponse
    recyclers: SEED_RECYCLERS, // RecyclerResponse
    records: [], // RecyclingRecordResponse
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

/** Removes all sample-mode data (devices, scans, accounts). Sign out afterwards to clear the session. */
export function resetSampleData() {
  Object.keys(localStorage)
    .filter((key) => key.startsWith('punarmulya.mock.') && key !== 'punarmulya.mock.session')
    .forEach((key) => localStorage.removeItem(key));
}

export function saveDb(db) {
  localStorage.setItem(DB_KEY, JSON.stringify(db));
}
