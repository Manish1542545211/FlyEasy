// Bookings persistence adapter with user-scoped isolation.
//
// Isolation Contract:
// - When a user is logged in, bookings are stored under `flyeasy_bookings_<uid>`.
// - When logged out (uid === null), booking list is empty [] and count is 0.
// - Existing test suites without Auth context use `flyeasy_user_bookings`.

import { isoDaysFromNow } from '../utils/format.js';

export const BOOKINGS_STORAGE_KEY = 'flyeasy_user_bookings';

let defaultBookingsCache = null;

/** The seeded demo booking (used only for backward compatibility in mock tests). */
export function getDefaultBookings() {
  if (!defaultBookingsCache) {
    defaultBookingsCache = [
      {
        id: 'BK-789012',
        flightId: 'FE-101',
        airline: 'IndiGo Express',
        flightNumber: '6E-2041',
        from: 'DEL',
        fromCity: 'New Delhi',
        to: 'BOM',
        toCity: 'Mumbai',
        departureTime: '06:15 AM',
        arrivalTime: '08:30 AM',
        date: isoDaysFromNow(3),
        passengerName: 'Aarav Sharma',
        passengerEmail: 'aarav.sharma@student.edu.in',
        passengerPhone: '+919876543210',
        seatNumber: '14B',
        cabinClass: 'Economy',
        price: 4850,
        gate: 'T3 - 15B',
        status: 'Confirmed',
        bookedAt: new Date().toISOString(),
      },
    ];
  }
  return defaultBookingsCache;
}

/** Returns the user-scoped storage key for a given Firebase UID. */
export function getUserBookingsKey(uid) {
  if (uid === undefined) return BOOKINGS_STORAGE_KEY;
  if (uid === null || !uid) return null;
  return `flyeasy_bookings_${uid}`;
}

/** Parses a raw storage value, returning empty array or parsed list. */
export function parseBookings(raw, fallbackToDefault = true) {
  if (!raw) return fallbackToDefault ? getDefaultBookings() : [];
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) return parsed;
  } catch (e) {
    console.error('Failed to parse bookings from localStorage', e);
  }
  return fallbackToDefault ? getDefaultBookings() : [];
}

/** Reads user-scoped bookings. When logged out (uid === null), returns []. */
export function readUserBookings(uid) {
  // If uid is explicitly null, user is logged out -> return empty list
  if (uid === null) {
    return [];
  }

  // If uid is undefined, running in isolated test mode without AuthProvider
  if (uid === undefined) {
    try {
      return parseBookings(localStorage.getItem(BOOKINGS_STORAGE_KEY), true);
    } catch (e) {
      console.error('Failed to read bookings from localStorage', e);
      return getDefaultBookings();
    }
  }

  // Real logged-in user with specific UID
  const key = getUserBookingsKey(uid);
  if (!key) return [];

  try {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (e) {
    console.error(`Failed to read bookings for user ${uid}`, e);
    return [];
  }
}

/** Writes user-scoped bookings. Safe against storage errors. */
export function writeUserBookings(bookings, uid) {
  if (uid === null) {
    return true; // Logged out, nothing to persist
  }

  const key = getUserBookingsKey(uid);
  if (!key) return true;

  try {
    localStorage.setItem(key, JSON.stringify(bookings || []));
    return true;
  } catch (e) {
    console.error(`Failed to save bookings for key ${key}`, e);
    return false;
  }
}

/** Reads the persisted bookings (backward compatibility). */
export function readBookings(uid) {
  return readUserBookings(uid);
}

/** Writes bookings (backward compatibility). */
export function writeBookings(bookings, uid) {
  return writeUserBookings(bookings, uid);
}

export const loadBookingsFromStorage = readUserBookings;
export const saveBookingsToStorage = writeUserBookings;
