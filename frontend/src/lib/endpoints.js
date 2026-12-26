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

// Material estimates
export const getScanEstimates = (scanId) => data(api.get(`/material-estimates/scan/${scanId}`));
