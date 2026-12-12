import { useCallback } from 'react';
import {
  getCachedItinerary,
  hasCachedItinerary,
  setCachedItinerary,
} from '../services/holidayCache.js';

/**
 * Thin, memo-stable wrapper around the `flyeasy_holiday_cache` storage key.
 * The cache stays a plain localStorage record (same shape as before) so the
 * data written by the previous vanilla build remains readable.
 */
export function useHolidayCache() {
  const getCached = useCallback((bookingId) => getCachedItinerary(bookingId), []);
  const hasCached = useCallback((bookingId) => hasCachedItinerary(bookingId), []);
  const setCached = useCallback(
    (bookingId, data, isFallback) => setCachedItinerary(bookingId, data, isFallback),
    []
  );

  return { getCached, hasCached, setCached };
}

export default useHolidayCache;
