// Thin wrappers over /api/v1. Trailing slashes match the backend routes exactly.
import { api } from './api';

const data = (promise) => promise.then((response) => response.data);

// Devices
export const listDevices = () => data(api.get('/devices/'));
export const getDevice = (id) => data(api.get(`/devices/${id}`));
export const createDevice = (payload) => data(api.post('/devices/', payload));
export const updateDevice = (id, payload) => data(api.put(`/devices/${id}`, payload));
export const deleteDevice = (id) => data(api.delete(`/devices/${id}`));

// Scans
export const listScans = () => data(api.get('/scans/'));
export const getScan = (id) => data(api.get(`/scans/${id}`));
export const createScan = (deviceId) => data(api.post('/scans/', { device_id: deviceId }));

/** Multipart upload with the field name the backend expects: "image". */
export function analyzeScan(id, file) {
  const form = new FormData();
  form.append('image', file, file.name);
  return data(api.post(`/scans/${id}/analyze`, form, { timeout: 120000 }));
}

// Recyclers (the backend only returns verified recyclers to users)
export const listRecyclers = () => data(api.get('/recyclers/'));
export const searchRecyclers = (city) => data(api.get('/recyclers/search', { params: { city } }));
export const getRecycler = (id) => data(api.get(`/recyclers/${id}`));

// Shop registration. A new shop starts unverified; only an administrator can verify it.
export const registerShop = (payload) => data(api.post('/recyclers/register-shop', payload));

/** The user's own shop, or null when they haven't registered one (the backend answers 404). */
export async function getMyShop() {
  try {
    return await data(api.get('/recyclers/my-shop'));
  } catch (error) {
    if (error.response?.status === 404) return null;
    throw error;
  }
}

// Recycling records. Users can create them; only admins/recyclers can change status.
export const createRecyclingRecord = (payload) => data(api.post('/recycling-records/', payload));
export const listDeviceRecyclingRecords = (deviceId) => data(api.get(`/recycling-records/device/${deviceId}`));

// Dashboard
export const getDashboardSummary = () => data(api.get('/dashboard/summary'));

// Material estimates
export const getScanEstimates = (scanId) => data(api.get(`/material-estimates/scan/${scanId}`));
