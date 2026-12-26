// Sample data only. Replace with GET /dashboard/summary, /devices/ and /scans/.
export const user = { name: 'Aarav' };

export const summary = {
  total_devices: 4,
  total_scans: 4,
  total_material_value: 96.04,
  total_recycling_records: 1,
};

export const scans = [
  { id: 1, device: 'Dell Inspiron 15', parts: 'Circuit board, battery', status: 'completed', value: 57.34, date: '24 Dec' },
  { id: 2, device: 'HP laptop adapter', parts: 'Wire', status: 'completed', value: 19.36, date: '22 Dec' },
  { id: 3, device: 'Desktop cooler', parts: 'Heat sink', status: 'completed', value: 19.34, date: '21 Dec' },
  { id: 4, device: 'Samsung Galaxy M31', parts: 'No result', status: 'failed', value: null, date: '20 Dec' },
];
