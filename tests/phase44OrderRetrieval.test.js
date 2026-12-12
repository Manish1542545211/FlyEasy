import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import {
  getDuffelOrder,
} from '../server/services/duffelService.mjs';
import {
  sanitizeDuffelOrder,
} from '../server/normalizeDuffel.mjs';
import { handleFlightApiRequest } from '../server/flightRoutes.mjs';
import { getFlightOrder, createFlightOrder } from '../src/services/flightsService.js';
import * as flightsService from '../src/services/flightsService.js';
import {
  bookingsReducer,
  initBookingsState,
  BOOKINGS_ACTIONS,
} from '../src/context/bookingsReducer.js';
import { BookingDetailsPage } from '../src/pages/BookingDetailsPage.jsx';
import { BookingsProvider } from '../src/context/BookingsContext.jsx';
import { UiProvider } from '../src/context/UiContext.jsx';
import { BOOKINGS_STORAGE_KEY } from '../src/services/bookingsStorage.js';

// ─────────────────────────────────────────────────
// BACKEND — getDuffelOrder Service Tests
// ─────────────────────────────────────────────────

describe('Phase 4.4: getDuffelOrder — Duffel Order Retrieval Service', () => {
  it('1. retrieves a valid order successfully from Duffel', async () => {
    const mockOrder = {
      id: 'ord_test_valid_001',
      booking_reference: 'ABCDEF',
      total_amount: '5000.00',
      total_currency: 'INR',
      created_at: '2026-10-15T10:00:00Z',
      live_mode: false,
      passengers: [
        { id: 'pas_1', given_name: 'Aarav', family_name: 'Sharma', email: 'a@b.com' },
      ],
      slices: [],
      owner: { name: 'IndiGo', iata_code: '6E' },
    };

    let capturedUrl = '';
    let capturedHeaders = {};

    const mockFetch = vi.fn().mockImplementation(async (url, init) => {
      capturedUrl = url;
      capturedHeaders = init.headers;
      return {
        ok: true,
        status: 200,
        json: async () => ({ data: mockOrder }),
      };
    });

    const result = await getDuffelOrder('ord_test_valid_001', {
      accessToken: 'duffel_test_token_xyz',
      fetchImpl: mockFetch,
    });

    expect(result.success).toBe(true);
    expect(result.order.id).toBe('ord_test_valid_001');
    expect(capturedUrl).toBe('https://api.duffel.com/air/orders/ord_test_valid_001');
    expect(capturedHeaders.Authorization).toBe('Bearer duffel_test_token_xyz');
    expect(capturedHeaders['Duffel-Version']).toBe('v2');
  });

  it('2. rejects when order ID is missing', async () => {
    const result = await getDuffelOrder('', { accessToken: 'valid_token' });
    expect(result.success).toBe(false);
    expect(result.error).toBe('INVALID_ORDER_ID');
  });

  it('3. rejects when order ID is null/undefined', async () => {
    const result1 = await getDuffelOrder(null, { accessToken: 'valid_token' });
    expect(result1.success).toBe(false);
    expect(result1.error).toBe('INVALID_ORDER_ID');

    const result2 = await getDuffelOrder(undefined, { accessToken: 'valid_token' });
    expect(result2.success).toBe(false);
    expect(result2.error).toBe('INVALID_ORDER_ID');
  });

  it('4. handles Duffel order-not-found response (404)', async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 404,
      json: async () => ({ errors: [{ message: 'Order not found' }] }),
    });

    const result = await getDuffelOrder('ord_nonexistent_999', {
      accessToken: 'valid_token',
      fetchImpl: mockFetch,
    });

    expect(result.success).toBe(false);
    expect(result.error).toBe('ORDER_NOT_FOUND');
    expect(result.message).toContain('not found');
  });

  it('5. handles Duffel unauthorized response (401)', async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 401,
      json: async () => ({ errors: [{ message: 'Unauthorized' }] }),
    });

    const result = await getDuffelOrder('ord_auth_test', {
      accessToken: 'bad_token',
      fetchImpl: mockFetch,
    });

    expect(result.success).toBe(false);
    expect(result.error).toBe('AUTH_FAILED');
  });

  it('6. handles Duffel API failure (500)', async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 500,
      json: async () => ({ errors: [{ message: 'Internal server error' }] }),
    });

    const result = await getDuffelOrder('ord_api_error', {
      accessToken: 'valid_token',
      fetchImpl: mockFetch,
    });

    expect(result.success).toBe(false);
    expect(result.error).toBe('DUFFEL_ERROR_500');
  });

  it('7. handles rate-limited response (429)', async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 429,
      json: async () => ({ errors: [{ message: 'Too many requests' }] }),
    });

    const result = await getDuffelOrder('ord_rate_limit', {
      accessToken: 'valid_token',
      fetchImpl: mockFetch,
    });

    expect(result.success).toBe(false);
    expect(result.error).toBe('RATE_LIMITED');
  });

  it('8. handles incomplete Duffel order response (missing id)', async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ data: { booking_reference: 'REF' } }),
    });

    const result = await getDuffelOrder('ord_incomplete', {
      accessToken: 'valid_token',
      fetchImpl: mockFetch,
    });

    expect(result.success).toBe(false);
    expect(result.error).toBe('INVALID_ORDER_RESPONSE');
  });

  it('9. never exposes access token in any error response', async () => {
    const secretToken = 'duffel_SUPER_SECRET_token_12345_NEVER_SHOW_THIS';

    const mockFetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 422,
      json: async () => ({ errors: [{ message: 'Validation failed' }] }),
    });

    const result = await getDuffelOrder('ord_token_test', {
      accessToken: secretToken,
      fetchImpl: mockFetch,
    });

    const serialized = JSON.stringify(result);
    expect(serialized).not.toContain(secretToken);
    expect(serialized).not.toContain('SUPER_SECRET');
  });

  it('10. handles network failure gracefully', async () => {
    const mockFetch = vi.fn().mockRejectedValue(new Error('Network failure'));

    const result = await getDuffelOrder('ord_network_fail', {
      accessToken: 'valid_token',
      fetchImpl: mockFetch,
    });

    expect(result.success).toBe(false);
    expect(result.error).toBe('NETWORK_ERROR');
  });

  it('11. handles timeout gracefully', async () => {
    const timeoutErr = new Error('Timeout');
    timeoutErr.name = 'TimeoutError';
    const mockFetch = vi.fn().mockRejectedValue(timeoutErr);

    const result = await getDuffelOrder('ord_timeout', {
      accessToken: 'valid_token',
      fetchImpl: mockFetch,
    });

    expect(result.success).toBe(false);
    expect(result.error).toBe('TIMEOUT');
  });

  it('12. rejects when accessToken is missing', async () => {
    const result = await getDuffelOrder('ord_no_token', { accessToken: '' });
    expect(result.success).toBe(false);
    expect(result.error).toBe('NO_ACCESS_TOKEN');
  });
});

// ─────────────────────────────────────────────────
// BACKEND — Order Normalization Tests
// ─────────────────────────────────────────────────

describe('Phase 4.4: sanitizeDuffelOrder — Order Normalization', () => {
  it('normalizes a complete Duffel order with all expected fields', () => {
    const rawOrder = {
      id: 'ord_norm_001',
      booking_reference: 'REF123',
      total_amount: '7200.00',
      total_currency: 'INR',
      created_at: '2026-10-15T12:00:00Z',
      live_mode: false,
      passengers: [
        {
          id: 'pas_1',
          given_name: 'Aarav',
          family_name: 'Sharma',
          title: 'mr',
          gender: 'm',
          born_on: '1998-06-15',
          email: 'aarav@example.com',
          phone_number: '+919876543210',
        },
      ],
      services: [
        {
          id: 'srv_1',
          type: 'seat',
          metadata: { designator: '12A' },
          total_amount: '200.00',
          total_currency: 'INR',
          passenger_ids: ['pas_1'],
          segment_ids: ['seg_1'],
        },
      ],
      slices: [
        {
          id: 'sli_1',
          origin: { iata_code: 'DEL', city_name: 'Delhi' },
          destination: { iata_code: 'BOM', city_name: 'Mumbai' },
          duration: 'PT2H15M',
          segments: [
            {
              id: 'seg_1',
              origin: { iata_code: 'DEL' },
              destination: { iata_code: 'BOM' },
              departing_at: '2026-10-15T08:00:00',
              arriving_at: '2026-10-15T10:15:00',
              operating_carrier: { name: 'IndiGo' },
              operating_carrier_flight_number: '204',
              aircraft: { name: 'Airbus A321neo' },
            },
          ],
        },
      ],
      owner: { name: 'IndiGo', iata_code: '6E' },
    };

    const sanitized = sanitizeDuffelOrder(rawOrder);

    expect(sanitized).not.toBeNull();
    expect(sanitized.id).toBe('ord_norm_001');
    expect(sanitized.bookingReference).toBe('REF123');
    expect(sanitized.totalAmount).toBe('7200.00');
    expect(sanitized.totalCurrency).toBe('INR');
    expect(sanitized.status).toBe('Confirmed');
    expect(sanitized.providerStatus).toBe('confirmed');
    expect(sanitized.liveMode).toBe(false);

    expect(sanitized.passengers).toHaveLength(1);
    expect(sanitized.passengers[0].givenName).toBe('Aarav');
    expect(sanitized.passengers[0].familyName).toBe('Sharma');
    expect(sanitized.passengers[0].fullName).toBe('Aarav Sharma');

    expect(sanitized.services).toHaveLength(1);
    expect(sanitized.services[0].designator).toBe('12A');

    expect(sanitized.slices).toHaveLength(1);
    expect(sanitized.slices[0].origin).toBe('DEL');
    expect(sanitized.slices[0].destination).toBe('BOM');
    expect(sanitized.slices[0].segments).toHaveLength(1);
    expect(sanitized.slices[0].segments[0].departureTime).toBe('08:00 AM');

    expect(sanitized.owner.name).toBe('IndiGo');
    expect(sanitized.owner.iataCode).toBe('6E');
  });

  it('returns null for null/undefined input', () => {
    expect(sanitizeDuffelOrder(null)).toBeNull();
    expect(sanitizeDuffelOrder(undefined)).toBeNull();
  });

  it('handles incomplete order (missing optional fields)', () => {
    const sanitized = sanitizeDuffelOrder({
      id: 'ord_minimal',
      total_amount: '100.00',
      total_currency: 'USD',
    });

    expect(sanitized).not.toBeNull();
    expect(sanitized.id).toBe('ord_minimal');
    expect(sanitized.bookingReference).toBeNull();
    expect(sanitized.passengers).toEqual([]);
    expect(sanitized.services).toEqual([]);
    expect(sanitized.slices).toEqual([]);
    expect(sanitized.status).toBe('Confirmed');
  });

  it('derives cancelled status from cancelled_at field', () => {
    const sanitized = sanitizeDuffelOrder({
      id: 'ord_cancelled',
      total_amount: '100.00',
      total_currency: 'USD',
      cancelled_at: '2026-10-15T14:00:00Z',
    });

    expect(sanitized.status).toBe('Cancelled');
    expect(sanitized.providerStatus).toBe('cancelled');
  });

  it('derives awaiting_payment status correctly', () => {
    const sanitized = sanitizeDuffelOrder({
      id: 'ord_awaiting',
      total_amount: '100.00',
      total_currency: 'USD',
      payment_status: { awaiting_payment: true },
    });

    expect(sanitized.status).toBe('Awaiting Payment');
    expect(sanitized.providerStatus).toBe('awaiting_payment');
  });

  it('derives confirmed status from paid payment_status', () => {
    const sanitized = sanitizeDuffelOrder({
      id: 'ord_paid',
      total_amount: '100.00',
      total_currency: 'USD',
      payment_status: { paid: true },
    });

    expect(sanitized.status).toBe('Confirmed');
    expect(sanitized.providerStatus).toBe('confirmed');
  });
});

// ─────────────────────────────────────────────────
// BACKEND — Route: GET /api/flights/orders/:orderId
// ─────────────────────────────────────────────────

describe('Phase 4.4: Backend Route GET /api/flights/orders/:orderId', () => {
  it('returns 200 with sanitized order on valid order retrieval', async () => {
    const mockOrder = {
      id: 'ord_route_001',
      booking_reference: 'REFABC',
      total_amount: '6000.00',
      total_currency: 'INR',
      created_at: '2026-10-15T12:00:00Z',
      live_mode: false,
      passengers: [
        { id: 'pas_1', given_name: 'Aarav', family_name: 'Sharma' },
      ],
      slices: [],
      owner: { name: 'IndiGo', iata_code: '6E' },
    };

    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ data: mockOrder }),
    });

    const res = await handleFlightApiRequest({
      method: 'GET',
      url: '/api/flights/orders/ord_route_001',
      accessToken: 'valid_token',
      fetchImpl: mockFetch,
    });

    expect(res.status).toBe(200);
    expect(res.payload.success).toBe(true);
    expect(res.payload.order.id).toBe('ord_route_001');
    expect(res.payload.order.bookingReference).toBe('REFABC');
    expect(res.payload.order.totalAmount).toBe('6000.00');
    expect(res.payload.order.status).toBe('Confirmed');
    expect(res.payload.order.passengers).toHaveLength(1);
    expect(res.payload.order.passengers[0].fullName).toBe('Aarav Sharma');
  });

  it('returns null for empty order ID path (falls through)', async () => {
    const res = await handleFlightApiRequest({
      method: 'GET',
      url: '/api/flights/orders/',
      accessToken: 'valid_token',
    });

    expect(res).toBeNull();
  });

  it('returns 404 when order is not found', async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 404,
      json: async () => ({ errors: [{ message: 'Not found' }] }),
    });

    const res = await handleFlightApiRequest({
      method: 'GET',
      url: '/api/flights/orders/ord_unknown_999',
      accessToken: 'valid_token',
      fetchImpl: mockFetch,
    });

    expect(res.status).toBe(404);
    expect(res.payload.success).toBe(false);
    expect(res.payload.error).toBe('ORDER_NOT_FOUND');
  });

  it('returns 503 when access token is unconfigured', async () => {
    const res = await handleFlightApiRequest({
      method: 'GET',
      url: '/api/flights/orders/ord_no_token',
      accessToken: '',
    });

    expect(res.status).toBe(503);
    expect(res.payload.error).toBe('NO_ACCESS_TOKEN');
  });

  it('returns 401 on Duffel auth failure', async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 401,
      json: async () => ({ errors: [{ message: 'Unauthorized' }] }),
    });

    const res = await handleFlightApiRequest({
      method: 'GET',
      url: '/api/flights/orders/ord_auth_fail',
      accessToken: 'bad_token',
      fetchImpl: mockFetch,
    });

    expect(res.status).toBe(401);
    expect(res.payload.error).toBe('AUTH_FAILED');
  });

  it('returns 429 on rate limiting', async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 429,
      json: async () => ({ errors: [{ message: 'Rate limited' }] }),
    });

    const res = await handleFlightApiRequest({
      method: 'GET',
      url: '/api/flights/orders/ord_rate_limited',
      accessToken: 'valid_token',
      fetchImpl: mockFetch,
    });

    expect(res.status).toBe(429);
    expect(res.payload.error).toBe('RATE_LIMITED');
  });

  it('never leaks access token in response', async () => {
    const secretToken = 'duffel_SECRET_ROUTE_TOKEN_99999';
    const mockFetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 500,
      json: async () => ({ errors: [{ message: 'Server error' }] }),
    });

    const res = await handleFlightApiRequest({
      method: 'GET',
      url: '/api/flights/orders/ord_sec_test',
      accessToken: secretToken,
      fetchImpl: mockFetch,
    });

    const serialized = JSON.stringify(res);
    expect(serialized).not.toContain(secretToken);
  });
});

// ─────────────────────────────────────────────────
// FRONTEND — getFlightOrder Service Tests
// ─────────────────────────────────────────────────

describe('Phase 4.4: Frontend getFlightOrder Service', () => {
  it('successfully retrieves and returns order from backend', async () => {
    const originalFetch = globalThis.fetch;
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        success: true,
        order: {
          id: 'ord_frontend_001',
          bookingReference: 'REF456',
          totalAmount: '4500.00',
          totalCurrency: 'INR',
          status: 'Confirmed',
        },
      }),
    });

    try {
      const result = await getFlightOrder('ord_frontend_001');
      expect(result.success).toBe(true);
      expect(result.order.id).toBe('ord_frontend_001');
      expect(result.order.bookingReference).toBe('REF456');

      expect(globalThis.fetch).toHaveBeenCalledWith(
        '/api/flights/orders/ord_frontend_001',
        expect.objectContaining({
          headers: expect.objectContaining({ Accept: 'application/json' }),
        })
      );
    } finally {
      globalThis.fetch = originalFetch;
    }
  });

  it('handles backend failure gracefully', async () => {
    const originalFetch = globalThis.fetch;
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 404,
      json: async () => ({
        success: false,
        error: 'ORDER_NOT_FOUND',
        message: 'Order not found',
      }),
    });

    try {
      const result = await getFlightOrder('ord_missing_order');
      expect(result.success).toBe(false);
      expect(result.error).toBe('ORDER_NOT_FOUND');
    } finally {
      globalThis.fetch = originalFetch;
    }
  });

  it('returns error for empty/missing order ID', async () => {
    const result1 = await getFlightOrder('');
    expect(result1.success).toBe(false);
    expect(result1.error).toBe('INVALID_ORDER_ID');

    const result2 = await getFlightOrder(null);
    expect(result2.success).toBe(false);
    expect(result2.error).toBe('INVALID_ORDER_ID');
  });

  it('handles network errors without crashing', async () => {
    const originalFetch = globalThis.fetch;
    globalThis.fetch = vi.fn().mockRejectedValue(new Error('Network failure'));

    try {
      const result = await getFlightOrder('ord_network_error');
      expect(result.success).toBe(false);
      expect(result.error).toBe('NETWORK_ERROR');
    } finally {
      globalThis.fetch = originalFetch;
    }
  });
});

// ─────────────────────────────────────────────────
// BOOKING SYNCHRONIZATION — Reducer Tests
// ─────────────────────────────────────────────────

describe('Phase 4.4: Booking Synchronization via Reducer', () => {
  it('UPDATE action merges synced Duffel fields into existing booking', () => {
    const initialBookings = [
      {
        id: 'ABCDEF',
        isDuffelTestOrder: true,
        duffelOrderId: 'ord_sync_001',
        price: 5000,
        currency: 'INR',
        status: 'Confirmed',
      },
    ];

    const state = initBookingsState(initialBookings);

    const newState = bookingsReducer(state, {
      type: BOOKINGS_ACTIONS.UPDATE,
      id: 'ABCDEF',
      fields: {
        bookingReference: 'NEWREF',
        price: 5200,
        status: 'Confirmed',
        providerStatus: 'confirmed',
        lastSyncedAt: '2026-10-15T14:00:00Z',
      },
    });

    const updated = newState.bookings.find((b) => b.id === 'ABCDEF');
    expect(updated.bookingReference).toBe('NEWREF');
    expect(updated.price).toBe(5200);
    expect(updated.lastSyncedAt).toBe('2026-10-15T14:00:00Z');
    expect(updated.providerStatus).toBe('confirmed');
    expect(newState.revision).toBe(state.revision + 1);
  });

  it('local booking remains available when Duffel retrieval fails', () => {
    const initialBookings = [
      {
        id: 'LOCAL_BOOKING_1',
        isDuffelTestOrder: true,
        duffelOrderId: 'ord_failed_sync',
        price: 3000,
        status: 'Confirmed',
      },
    ];

    const state = initBookingsState(initialBookings);

    const sameState = bookingsReducer(state, {
      type: BOOKINGS_ACTIONS.UPDATE,
      id: 'NONEXISTENT_ID',
      fields: { status: 'Changed' },
    });

    expect(sameState.bookings).toHaveLength(1);
    expect(sameState.bookings[0].id).toBe('LOCAL_BOOKING_1');
    expect(sameState.bookings[0].status).toBe('Confirmed');
    expect(sameState.revision).toBe(0);
  });

  it('existing non-Duffel bookings continue working after sync updates', () => {
    const initialBookings = [
      {
        id: 'DUFFEL_BK',
        isDuffelTestOrder: true,
        duffelOrderId: 'ord_mixed_1',
        price: 5000,
        status: 'Confirmed',
      },
      {
        id: 'LOCAL_BK',
        price: 3000,
        airline: 'Air India',
        status: 'Confirmed',
      },
    ];

    const state = initBookingsState(initialBookings);

    const newState = bookingsReducer(state, {
      type: BOOKINGS_ACTIONS.UPDATE,
      id: 'DUFFEL_BK',
      fields: { price: 5500, bookingReference: 'SYNCREF' },
    });

    const duffelBk = newState.bookings.find((b) => b.id === 'DUFFEL_BK');
    expect(duffelBk.price).toBe(5500);
    expect(duffelBk.bookingReference).toBe('SYNCREF');

    const localBk = newState.bookings.find((b) => b.id === 'LOCAL_BK');
    expect(localBk.price).toBe(3000);
    expect(localBk.airline).toBe('Air India');
    expect(localBk.status).toBe('Confirmed');
  });

  it('existing booking creation flow (ADD) remains working', () => {
    const state = initBookingsState([]);

    const newBooking = {
      id: 'NEW_BK_001',
      airline: 'IndiGo',
      price: 4500,
      status: 'Confirmed',
    };

    const newState = bookingsReducer(state, {
      type: BOOKINGS_ACTIONS.ADD,
      booking: newBooking,
    });

    expect(newState.bookings).toHaveLength(1);
    expect(newState.bookings[0].id).toBe('NEW_BK_001');
    expect(newState.revision).toBe(1);
  });

  it('sync does not create duplicate bookings (UPDATE only modifies existing)', () => {
    const initialBookings = [
      { id: 'BK_UNIQUE', isDuffelTestOrder: true, duffelOrderId: 'ord_dedup', price: 5000 },
    ];

    const state = initBookingsState(initialBookings);

    const state1 = bookingsReducer(state, {
      type: BOOKINGS_ACTIONS.UPDATE,
      id: 'BK_UNIQUE',
      fields: { price: 5100, lastSyncedAt: '2026-10-15T14:00:00Z' },
    });

    const state2 = bookingsReducer(state1, {
      type: BOOKINGS_ACTIONS.UPDATE,
      id: 'BK_UNIQUE',
      fields: { price: 5200, lastSyncedAt: '2026-10-15T15:00:00Z' },
    });

    expect(state2.bookings).toHaveLength(1);
    expect(state2.bookings[0].price).toBe(5200);
  });
});

// ─────────────────────────────────────────────────
// SECURITY AUDIT
// ─────────────────────────────────────────────────

describe('Phase 4.4: Security — Token Non-Exposure', () => {
  it('getDuffelOrder never includes token in returned data', async () => {
    const secretToken = 'duffel_test_SECURITY_AUDIT_TOKEN_abc123';

    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        data: { id: 'ord_sec_1', total_amount: '100', total_currency: 'USD' },
      }),
    });

    const result = await getDuffelOrder('ord_sec_1', {
      accessToken: secretToken,
      fetchImpl: mockFetch,
    });

    expect(JSON.stringify(result)).not.toContain(secretToken);
  });

  it('route handler never includes token in response payload', async () => {
    const secretToken = 'duffel_test_ROUTE_SECURITY_xyz789';

    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        data: {
          id: 'ord_sec_route',
          total_amount: '100',
          total_currency: 'USD',
          owner: {},
        },
      }),
    });

    const res = await handleFlightApiRequest({
      method: 'GET',
      url: '/api/flights/orders/ord_sec_route',
      accessToken: secretToken,
      fetchImpl: mockFetch,
    });

    const serialized = JSON.stringify(res);
    expect(serialized).not.toContain(secretToken);
    expect(serialized).not.toContain('Authorization');
    expect(serialized).not.toContain('Bearer');
  });
});

// ─────────────────────────────────────────────────
// UI / INTEGRATION — BookingDetailsPage Duffel Synchronization
// ─────────────────────────────────────────────────

describe('Phase 4.4: BookingDetailsPage — Duffel Order Synchronization', () => {
  const originalFetch = globalThis.fetch;

  afterEach(() => {
    globalThis.fetch = originalFetch;
    localStorage.clear();
    vi.restoreAllMocks();
  });

  function renderBookingDetails(bookingId, initialBookings) {
    localStorage.setItem(BOOKINGS_STORAGE_KEY, JSON.stringify(initialBookings));
    return render(
      React.createElement(
        MemoryRouter,
        { initialEntries: [`/bookings/${bookingId}`] },
        React.createElement(
          UiProvider,
          null,
          React.createElement(
            BookingsProvider,
            null,
            React.createElement(
              Routes,
              null,
              React.createElement(Route, {
                path: '/bookings/:id',
                element: React.createElement(BookingDetailsPage),
              })
            )
          )
        )
      )
    );
  }

  it('synchronizes a Duffel test order on mount and updates booking status', async () => {
    const testBooking = {
      id: 'BK_DUFFEL_001',
      flightId: 'FE-101',
      airline: 'IndiGo Express',
      flightNumber: '6E-2041',
      from: 'DEL',
      fromCity: 'New Delhi',
      to: 'BOM',
      toCity: 'Mumbai',
      departureTime: '06:15 AM',
      arrivalTime: '08:30 AM',
      passengerName: 'Aarav Sharma',
      cabinClass: 'Economy',
      price: 4500,
      currency: 'INR',
      status: 'Confirmed',
      isDuffelTestOrder: true,
      duffelOrderId: 'ord_sync_page_001',
    };

    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        success: true,
        order: {
          id: 'ord_sync_page_001',
          bookingReference: 'DUFFEL_REF_999',
          totalAmount: '4900.00',
          totalCurrency: 'INR',
          status: 'Confirmed',
          providerStatus: 'confirmed',
          passengers: [{ fullName: 'Aarav Sharma' }],
        },
      }),
    });

    renderBookingDetails('BK_DUFFEL_001', [testBooking]);

    // Initial render displays booking
    expect(screen.getByText('Aarav Sharma')).toBeInTheDocument();
    expect(screen.getByText('6E-2041')).toBeInTheDocument();

    // After synchronization completes, updated booking reference and sync badge appear
    await waitFor(() => {
      expect(screen.getByText(/Booking Reference: DUFFEL_REF_999/i)).toBeInTheDocument();
    });
    expect(screen.getByText(/✓ Synced/i)).toBeInTheDocument();
  });

  it('preserves local booking when Duffel synchronization fails (non-destructive)', async () => {
    const testBooking = {
      id: 'BK_DUFFEL_FAIL',
      flightId: 'FE-102',
      airline: 'Air India',
      flightNumber: 'AI-101',
      from: 'BOM',
      fromCity: 'Mumbai',
      to: 'DEL',
      toCity: 'New Delhi',
      departureTime: '09:00 AM',
      arrivalTime: '11:15 AM',
      passengerName: 'Rohit Verma',
      cabinClass: 'Economy',
      price: 5200,
      currency: 'INR',
      status: 'Confirmed',
      isDuffelTestOrder: true,
      duffelOrderId: 'ord_failing_order',
    };

    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 404,
      json: async () => ({
        success: false,
        error: 'ORDER_NOT_FOUND',
        message: 'Duffel order not found',
      }),
    });

    renderBookingDetails('BK_DUFFEL_FAIL', [testBooking]);

    // Error badge appears
    await waitFor(() => {
      expect(screen.getByText(/Duffel order not found/i)).toBeInTheDocument();
    });

    // Local booking remains visible and is NOT removed/destroyed
    expect(screen.getByText('Rohit Verma')).toBeInTheDocument();
    expect(screen.getByText('AI-101')).toBeInTheDocument();
  });

  it('leaves non-Duffel bookings unaffected without calling Duffel API', async () => {
    const normalBooking = {
      id: 'BK_NORMAL_001',
      flightId: 'FE-201',
      airline: 'SpiceJet',
      flightNumber: 'SG-8105',
      from: 'BLR',
      fromCity: 'Bengaluru',
      to: 'DEL',
      toCity: 'New Delhi',
      departureTime: '10:00 AM',
      arrivalTime: '12:45 PM',
      passengerName: 'Priya Patel',
      cabinClass: 'Economy',
      price: 3800,
      currency: 'INR',
      status: 'Confirmed',
    };

    const fetchSpy = vi.fn();
    globalThis.fetch = fetchSpy;

    renderBookingDetails('BK_NORMAL_001', [normalBooking]);

    expect(screen.getByText('Priya Patel')).toBeInTheDocument();
    expect(screen.getByText('SG-8105')).toBeInTheDocument();
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(screen.queryByText(/Syncing with Duffel/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/✓ Synced/i)).not.toBeInTheDocument();
  });
});

