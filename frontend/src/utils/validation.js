/**
 * Shared client-side validators for the custom (non-native) form errors.
 * Forms use `noValidate` + these helpers so the browser never shows its
 * own validation bubbles; every failure is shown inline instead.
 */

/** Loose but practical email check (same shape the backend expects). */
export function isValidEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(value || '').trim());
}

/** True when `value` is a real calendar date in YYYY-MM-DD form. */
export function isValidDateString(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(value || ''))) return false;
  const [y, m, d] = String(value).split('-').map(Number);
  const parsed = new Date(Date.UTC(y, m - 1, d));
  return (
    parsed.getUTCFullYear() === y &&
    parsed.getUTCMonth() === m - 1 &&
    parsed.getUTCDate() === d
  );
}

/**
 * Parse a rupee amount string. Returns the amount in paise, or `null`
 * when the value is missing, not a finite number, or not positive.
 */
export function parsePositiveAmount(value) {
  if (value === '' || value === null || value === undefined) return null;
  const num = parseFloat(String(value).trim().replace(/,/g, ''));
  if (!Number.isFinite(num) || num <= 0) return null;
  return Math.round(num * 100);
}

/** True when `value` parses to a finite number greater than zero. */
export function isPositiveNumber(value) {
  const num = parseFloat(String(value ?? '').trim().replace(/,/g, ''));
  return Number.isFinite(num) && num > 0;
}
