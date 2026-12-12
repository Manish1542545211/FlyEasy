import { describe, it, expect, beforeEach } from 'vitest';
import {
  convertToINR,
  formatPriceINR,
  formatINRDisplay,
  createPriceBreakdown,
  EXCHANGE_RATES_TO_INR,
} from '../src/utils/currency.js';
import { normalizeIndianPhone, validatePassengerField } from '../src/features/booking/passengerValidation.js';
import {
  loadBookingsFromStorage,
  saveBookingsToStorage,
  getUserBookingsKey,
} from '../src/services/bookingsStorage.js';
import { normalizeDuffelOffer } from '../server/normalizeDuffel.mjs';

describe('Phase 1: Centralized Currency Conversion & Display', () => {
  it('converts EUR, USD, and GBP to INR using centralized exchange rate', () => {
    expect(convertToINR(100, 'EUR')).toBe(Math.round(100 * EXCHANGE_RATES_TO_INR.EUR));
    expect(convertToINR(100, 'USD')).toBe(Math.round(100 * EXCHANGE_RATES_TO_INR.USD));
    expect(convertToINR(100, 'GBP')).toBe(Math.round(100 * EXCHANGE_RATES_TO_INR.GBP));
    expect(convertToINR(5000, 'INR')).toBe(5000);
  });

  it('formats display strings with Indian Rupee symbol (₹) only', () => {
    const formatted = formatINRDisplay(86, 'EUR');
    expect(formatted.startsWith('₹')).toBe(true);
    expect(formatted).not.toContain('EUR');
    expect(formatted).not.toContain('€');
    expect(formatted).not.toContain('$');
  });

  it('preserves provider amount and currency alongside INR displayAmount', () => {
    const breakdown = createPriceBreakdown(86, 'EUR');
    expect(breakdown.providerAmount).toBe('86.00');
    expect(breakdown.providerCurrency).toBe('EUR');
    expect(breakdown.displayCurrency).toBe('INR');
    expect(breakdown.displayAmount).toBe(Math.round(86 * EXCHANGE_RATES_TO_INR.EUR));
    expect(breakdown.formatted || breakdown.displayFormatted).toContain('₹');
  });
});

describe('Phase 4: Indian Phone Normalization & Validation', () => {
  it('normalizes 10-digit Indian numbers with prefixes to +91XXXXXXXXXX', () => {
    expect(normalizeIndianPhone('9876543210')).toBe('+919876543210');
    expect(normalizeIndianPhone('+919876543210')).toBe('+919876543210');
    expect(normalizeIndianPhone('919876543210')).toBe('+919876543210');
    expect(normalizeIndianPhone('09876543210')).toBe('+919876543210');
    expect(normalizeIndianPhone('+91 98765 43210')).toBe('+919876543210');
  });

  it('validates single passenger fields inline immediately', () => {
    expect(validatePassengerField('fullName', '')).toBe('Full name is required.');
    expect(validatePassengerField('fullName', 'Rajesh Kumar')).toBeNull();

    expect(validatePassengerField('phone', '12345')).toBe('Phone number must have at least 10 digits.');
    expect(validatePassengerField('phone', '9876543210')).toBeNull();

    expect(validatePassengerField('age', '0')).toBe('Please enter a valid age (1–120).');
    expect(validatePassengerField('age', '35')).toBeNull();

    expect(validatePassengerField('email', 'bademail')).toBe('Please enter a valid email address.');
    expect(validatePassengerField('email', 'rajesh@example.com')).toBeNull();
  });
});

describe('Phase 8: My Bookings User Isolation (User-Scoped Storage)', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('creates user-scoped storage keys and prevents cross-user pollution', () => {
    const keyUserA = getUserBookingsKey('user_A_123');
    const keyUserB = getUserBookingsKey('user_B_456');

    expect(keyUserA).toBe('flyeasy_bookings_user_A_123');
    expect(keyUserB).toBe('flyeasy_bookings_user_B_456');
    expect(getUserBookingsKey(null)).toBeNull();
  });

  it('returns empty bookings array when user is logged out (uid === null)', () => {
    saveBookingsToStorage([{ id: 'b1', passengerName: 'Anon' }], 'user_A');
    expect(loadBookingsFromStorage(null)).toEqual([]);
  });

  it('User B cannot see User A bookings', () => {
    const bookingA = {
      id: 'BK-1001',
      airline: 'IndiGo',
      price: 4500,
      currency: 'INR',
      passengerName: 'User A',
      userId: 'user_A',
    };
    const bookingB = {
      id: 'BK-2002',
      airline: 'Air India',
      price: 6200,
      currency: 'INR',
      passengerName: 'User B',
      userId: 'user_B',
    };

    saveBookingsToStorage([bookingA], 'user_A');
    saveBookingsToStorage([bookingB], 'user_B');

    const loadedA = loadBookingsFromStorage('user_A');
    const loadedB = loadBookingsFromStorage('user_B');

    expect(loadedA).toHaveLength(1);
    expect(loadedA[0].id).toBe('BK-1001');

    expect(loadedB).toHaveLength(1);
    expect(loadedB[0].id).toBe('BK-2002');
  });
});

describe('Phase 5: Duffel Offer Normalization & Fare Options', () => {
  it('normalizes offer with INR displayAmount, providerAmount and providerCurrency', () => {
    const rawOffer = {
      id: 'off_test_123',
      total_amount: '86.00',
      total_currency: 'EUR',
      slices: [
        {
          id: 'sli_1',
          origin: { iata_code: 'DEL', city_name: 'Delhi' },
          destination: { iata_code: 'BOM', city_name: 'Mumbai' },
          segments: [
            {
              id: 'seg_1',
              origin: { iata_code: 'DEL', city_name: 'Delhi' },
              destination: { iata_code: 'BOM', city_name: 'Mumbai' },
              departing_at: '2026-10-15T08:00:00Z',
              arriving_at: '2026-10-15T10:15:00Z',
              operating_carrier: { name: 'IndiGo', iata_code: '6E' },
              marketing_carrier_flight_number: '204',
              passengers: [
                {
                  cabin_class: 'economy',
                  baggages: [{ type: 'checked', quantity: 1 }],
                },
              ],
            },
          ],
        },
      ],
      passenger_identity_documents_required: false,
    };

    const normalized = normalizeDuffelOffer(rawOffer);
    expect(normalized.providerAmount).toBe(86);
    expect(normalized.providerCurrency).toBe('EUR');
    expect(normalized.displayCurrency).toBe('INR');
    expect(normalized.displayAmount).toBe(Math.round(86 * EXCHANGE_RATES_TO_INR.EUR));
    expect(normalized.from).toBe('DEL');
    expect(normalized.to).toBe('BOM');
  });
});
