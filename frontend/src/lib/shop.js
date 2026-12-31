// Shop registration helpers. Field names and limits follow the backend:
// schemas/recycler.py (RecyclerCreate), models/recycler.py (column lengths) and
// services/recycler_service.py (name, address, city and state must not be blank).

export const EMPTY_SHOP = {
  name: '',
  address: '',
  city: '',
  state: '',
  pincode: '',
  contact_number: '',
  email: '',
};

/** Column lengths in models/recycler.py. */
export const SHOP_LIMITS = { name: 150, address: 500, city: 100, state: 100, email: 255 };

/** Suggestions only: the backend accepts any state name. */
export const INDIAN_STATES = [
  'Andaman and Nicobar Islands',
  'Andhra Pradesh',
  'Arunachal Pradesh',
  'Assam',
  'Bihar',
  'Chandigarh',
  'Chhattisgarh',
  'Dadra and Nagar Haveli and Daman and Diu',
  'Delhi',
  'Goa',
  'Gujarat',
  'Haryana',
  'Himachal Pradesh',
  'Jammu and Kashmir',
  'Jharkhand',
  'Karnataka',
  'Kerala',
  'Ladakh',
  'Lakshadweep',
  'Madhya Pradesh',
  'Maharashtra',
  'Manipur',
  'Meghalaya',
  'Mizoram',
  'Nagaland',
  'Odisha',
  'Puducherry',
  'Punjab',
  'Rajasthan',
  'Sikkim',
  'Tamil Nadu',
  'Telangana',
  'Tripura',
  'Uttar Pradesh',
  'Uttarakhand',
  'West Bengal',
];

/** "411 001" -> "411001" */
export const normalisePincode = (value) => value.replace(/\s+/g, '');

/** Accepts "+91 98765 43210", "098765-43210" or "9876543210" and returns the 10 digits. */
export function normaliseMobile(value) {
  let digits = value.replace(/[\s\-().]/g, '');
  if (digits.startsWith('+91')) digits = digits.slice(3);
  else if (digits.length === 12 && digits.startsWith('91')) digits = digits.slice(2);
  else if (digits.length === 11 && digits.startsWith('0')) digits = digits.slice(1);
  return digits;
}

const LABELS = { name: 'shop name', address: 'address', city: 'city', state: 'state' };

/**
 * Required: name, address, city, state (the backend rejects blanks).
 * Optional: pincode, contact number, email and location, checked only when filled in.
 */
export function validateShop(values) {
  const errors = {};
  for (const field of ['name', 'address', 'city', 'state']) {
    const value = values[field].trim();
    if (!value) errors[field] = `Enter the ${LABELS[field]}.`;
    else if (value.length > SHOP_LIMITS[field]) errors[field] = `Keep the ${LABELS[field]} to ${SHOP_LIMITS[field]} characters or fewer.`;
  }

  const pincode = normalisePincode(values.pincode);
  if (pincode && !/^[1-9]\d{5}$/.test(pincode)) errors.pincode = 'Enter a 6-digit pincode, like 411001.';

  const mobile = normaliseMobile(values.contact_number);
  if (values.contact_number.trim() && !/^[6-9]\d{9}$/.test(mobile)) {
    errors.contact_number = 'Enter a 10-digit mobile number starting with 6, 7, 8 or 9, like 9876543210.';
  }

  const email = values.email.trim();
  if (email) {
    if (email.length > SHOP_LIMITS.email) errors.email = 'Keep the email to 255 characters or fewer.';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.email = 'Enter a valid email address, like shop@example.com.';
  }
  return errors;
}

/** Body for POST /recyclers/register-shop. Empty optional fields are sent as null. */
export function toShopPayload(values, location) {
  const pincode = normalisePincode(values.pincode);
  const mobile = values.contact_number.trim() ? normaliseMobile(values.contact_number) : '';
  return {
    name: values.name.trim(),
    address: values.address.trim(),
    city: values.city.trim(),
    state: values.state.trim(),
    pincode: pincode || null,
    contact_number: mobile || null,
    email: values.email.trim() || null,
    latitude: location ? location.latitude : null,
    longitude: location ? location.longitude : null,
  };
}

/**
 * Turns a backend error into errors next to the fields where possible.
 * 400: "<field> is required and cannot be empty" (recycler_service.py).
 * 422: FastAPI validation list, e.g. an email that EmailStr rejects.
 */
export function fieldErrorsFromResponse(error) {
  const status = error?.response?.status;
  const detail = error?.response?.data?.detail;
  const fields = {};
  if (status === 400 && typeof detail === 'string') {
    const match = detail.match(/^(\w+) is required/);
    if (match && LABELS[match[1]]) fields[match[1]] = `Enter the ${LABELS[match[1]]}.`;
  }
  if (status === 422 && Array.isArray(detail)) {
    for (const item of detail) {
      const field = item?.loc?.[1];
      if (field === 'email') fields.email = 'Enter a valid email address, like shop@example.com.';
      else if (field in EMPTY_SHOP) fields[field] = item.msg;
      else if (field === 'latitude' || field === 'longitude') fields.location = 'The map pin could not be saved. Place it again.';
    }
  }
  return fields;
}

/** 6 decimal places is about 10 cm: plenty for a shop. */
export const roundCoordinate = (n) => Math.round(n * 1e6) / 1e6;
