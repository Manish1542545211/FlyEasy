// Shared formatting helpers. Behaviour mirrors the vanilla implementation,
// including its use of UTC dates (`toISOString`) for "today" values.

/** Today as `YYYY-MM-DD` using UTC, matching the original app exactly. */
export function todayISO() {
  return new Date().toISOString().split('T')[0];
}

/** ISO date string N days from now (UTC), used by seeded/demo data. */
export function isoDaysFromNow(days) {
  return new Date(Date.now() + 86400000 * days).toISOString().split('T')[0];
}

/** Long, human readable date ("Monday, 12 October 2026"). */
export function formatLongDate(dateStr) {
  if (!dateStr) return 'Not selected';
  const d = new Date(dateStr + 'T00:00:00');
  return d.toLocaleDateString('en-IN', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

/** Short date used by the results header ("Mon, 12 Oct 2026"). */
export function formatShortDate(dateStr) {
  if (!dateStr) return '';
  const d = new Date(dateStr + 'T00:00:00');
  return d.toLocaleDateString('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

/** Indian-grouped integer formatting ("4,850"). */
export function formatINR(value) {
  return Number(value || 0).toLocaleString('en-IN');
}

/** Parses a duration string such as "2h 15m" into minutes. */
export function toMins(duration) {
  const safe = duration || '';
  const h = parseInt(safe, 10) || 0;
  const m = parseInt(safe.split('h')[1], 10) || 0;
  return h * 60 + m;
}

/** "1 Passenger" / "3 Passengers" */
export function pluralizePassengers(count) {
  return `${count} Passenger${count > 1 ? 's' : ''}`;
}

export {
  EXCHANGE_RATES_TO_INR,
  convertToINR,
  formatINRDisplay,
  formatPriceINR,
  createPriceBreakdown,
} from './currency.js';
