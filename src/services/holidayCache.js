// Holiday itinerary cache.
//
// STORAGE CONTRACT (must never change):
//   key   : 'flyeasy_holiday_cache'
//   value : JSON object { [bookingId]: { data, isFallback } }
//
// The literal 'custom' bucket is used when the user plans a trip without an
// existing booking.

export const HOLIDAY_CACHE_KEY = 'flyeasy_holiday_cache';

/** Reads the whole cache (never throws). */
export function getHolidayCache() {
  try {
    const raw = localStorage.getItem(HOLIDAY_CACHE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

/** Writes the whole cache (never throws). */
export function saveHolidayCache(cache) {
  try {
    localStorage.setItem(HOLIDAY_CACHE_KEY, JSON.stringify(cache));
    return true;
  } catch {
    return false;
  }
}

/** Returns the cached `{ data, isFallback }` entry for a booking id. */
export function getCachedItinerary(bookingId) {
  if (!bookingId) return null;
  return getHolidayCache()[bookingId] || null;
}

/** Stores an itinerary for a booking id. */
export function setCachedItinerary(bookingId, data, isFallback) {
  const cache = getHolidayCache();
  cache[bookingId] = { data, isFallback };
  saveHolidayCache(cache);
}

/** True when an itinerary exists for the booking (used on the confirmation page). */
export function hasCachedItinerary(bookingId) {
  return Boolean(getCachedItinerary(bookingId));
}
