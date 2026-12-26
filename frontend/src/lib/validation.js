export function validateEmail(value) {
  const email = value.trim();
  if (!email) return 'Enter your email address.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return 'Enter a valid email address, like name@example.com.';
  return undefined;
}

export const MIN_PASSWORD_LENGTH = 6;

export function validateNewPassword(value) {
  if (!value) return 'Choose a password.';
  if (value.length < MIN_PASSWORD_LENGTH) return `Use at least ${MIN_PASSWORD_LENGTH} characters.`;
  return undefined;
}

export function validateFullName(value) {
  const name = value.trim();
  if (!name) return 'Enter your full name.';
  if (name.length > 100) return 'Keep your name under 100 characters.';
  return undefined;
}
