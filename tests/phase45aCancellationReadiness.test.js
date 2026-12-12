import React from 'react';
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { sanitizeDuffelOrder } from '../server/normalizeDuffel.mjs';
import { getDuffelOrder } from '../server/services/duffelService.mjs';
import { handleFlightApiRequest } from '../server/flightRoutes.mjs';
import {
  bookingsReducer,
  initBookingsState,
  BOOKINGS_ACTIONS,
} from '../src/context/bookingsReducer.js';
import { BookingDetailsPage } from '../src/pages/BookingDetailsPage.jsx';
import { BookingsPage } from '../src/pages/BookingsPage.jsx';
import { BookingsProvider } from '../src/context/BookingsContext.jsx';
import { UiProvider } from '../src/context/UiContext.jsx';
import { ConfirmDialog } from '../src/components/ConfirmDialog.jsx';
import { BOOKINGS_STORAGE_KEY } from '../src/services/bookingsStorage.js';

// ─────────────────────────────────────────────────
// PHASE 4.5A: CANCELLATION READINESS & ELIGIBILITY
// ─────────────────────────────────────────────────

describe('Phase 4.5A: Normalization of Cancellation Eligibility', () => {
  it('1. order with available_actions containing "cancel" sets canCancel = true', () => {
    const rawOrder = {
      id: 'ord_cancel_eligible_01',
      total_amount: '120.00',
      total_currency: 'GBP',
      available_actions: ['cancel', 'change', 'update'],
      payment_status: { paid: true },
    };

    const sanitized = sanitizeDuffelOrder(rawOrder);
    expect(sanitized.canCancel).toBe(true);
    expect(sanitized.availableActions).toEqual(['cancel', 'change', 'update']);
    expect(sanitized.cancelledAt).toBeNull();
  });

  it('2. order without "cancel" in available_actions sets canCancel = false', () => {
    const rawOrder = {
      id: 'ord_not_cancellable_02',
      total_amount: '150.00',
      total_currency: 'EUR',
      available_actions: ['update'],
      payment_status: { paid: true },
    };

    const sanitized = sanitizeDuffelOrder(rawOrder);
    expect(sanitized.canCancel).toBe(false);
    expect(sanitized.availableActions).toEqual(['update']);
  });

  it('3. missing or non-array available_actions defaults safely to canCancel = false', () => {
    const orderWithNull = sanitizeDuffelOrder({
      id: 'ord_missing_actions_01',
      available_actions: null,
    });
    expect(orderWithNull.canCancel).toBe(false);
    expect(orderWithNull.availableActions).toEqual([]);

    const orderWithUndefined = sanitizeDuffelOrder({
      id: 'ord_missing_actions_02',
    });
    expect(orderWithUndefined.canCancel).toBe(false);
    expect(orderWithUndefined.availableActions).toEqual([]);

    const orderWithInvalidType = sanitizeDuffelOrder({
      id: 'ord_missing_actions_03',
      available_actions: 'cancel',
    });
    expect(orderWithInvalidType.canCancel).toBe(false);
    expect(orderWithInvalidType.availableActions).toEqual([]);
  });

  it('4. preserves actual provider status and disables canCancel if cancelled_at exists', () => {
    const rawOrder = {
      id: 'ord_already_cancelled',
      cancelled_at: '2026-10-05T10:00:00Z',
      available_actions: ['cancel'], // even if Duffel still lists it defensively
    };

    const sanitized = sanitizeDuffelOrder(rawOrder);
    expect(sanitized.status).toBe('Cancelled');
    expect(sanitized.providerStatus).toBe('cancelled');
    expect(sanitized.cancelledAt).toBe('2026-10-05T10:00:00Z');
    expect(sanitized.canCancel).toBe(false);
  });

  it('5. existing Phase 4.4 normalization fields continue working unchanged', () => {
    const rawOrder = {
      id: 'ord_compat_check',
      booking_reference: 'XYZ987',
      total_amount: '450.00',
      total_currency: 'USD',
      live_mode: false,
      available_actions: ['cancel'],
      passengers: [{ id: 'pas_1', given_name: 'John', family_name: 'Doe' }],
      slices: [
        {
          id: 'sli_1',
          origin: { iata_code: 'LTN' },
          destination: { iata_code: 'SYD' },
          segments: [],
        },
      ],
      owner: { name: 'Duffel Airways', iata_code: 'ZZ' },
    };

    const sanitized = sanitizeDuffelOrder(rawOrder);
    expect(sanitized.id).toBe('ord_compat_check');
    expect(sanitized.bookingReference).toBe('XYZ987');
    expect(sanitized.totalAmount).toBe('450.00');
    expect(sanitized.totalCurrency).toBe('USD');
    expect(sanitized.status).toBe('Confirmed');
    expect(sanitized.providerStatus).toBe('confirmed');
    expect(sanitized.canCancel).toBe(true);
    expect(sanitized.passengers[0].fullName).toBe('John Doe');
    expect(sanitized.slices[0].origin).toBe('LTN');
    expect(sanitized.slices[0].destination).toBe('SYD');
    expect(sanitized.owner.iataCode).toBe('ZZ');
  });
});

// ─────────────────────────────────────────────────
// BOOKING SYNCHRONIZATION & STORAGE
// ─────────────────────────────────────────────────

describe('Phase 4.5A: Booking Synchronization & Reducer', () => {
  it('6. UPDATE action merges canCancel and availableActions into existing booking', () => {
    const state = initBookingsState([
      {
        id: 'BK_SYNC_01',
        isDuffelTestOrder: true,
        duffelOrderId: 'ord_test_sync',
        price: 5000,
        status: 'Confirmed',
      },
    ]);

    const updatedState = bookingsReducer(state, {
      type: BOOKINGS_ACTIONS.UPDATE,
      id: 'BK_SYNC_01',
      fields: {
        canCancel: true,
        availableActions: ['cancel', 'change'],
        providerStatus: 'confirmed',
        lastSyncedAt: '2026-10-05T12:00:00Z',
      },
    });

    const booking = updatedState.bookings.find((b) => b.id === 'BK_SYNC_01');
    expect(booking.canCancel).toBe(true);
    expect(booking.availableActions).toEqual(['cancel', 'change']);
    expect(booking.providerStatus).toBe('confirmed');
    expect(booking.price).toBe(5000);
  });

  it('7. non-Duffel bookings remain completely unaffected by Duffel fields', () => {
    const state = initBookingsState([
      {
        id: 'BK_LOCAL_AI',
        flightId: 'FE-101',
        airline: 'Air India',
        price: 4000,
        status: 'Confirmed',
      },
    ]);

    expect(state.bookings[0].isDuffelTestOrder).toBeFalsy();
    expect(state.bookings[0].canCancel).toBeUndefined();
    expect(state.bookings[0].availableActions).toBeUndefined();

    // Standard local cancellation removes the booking normally
    const cancelledState = bookingsReducer(state, {
      type: BOOKINGS_ACTIONS.CANCEL,
      id: 'BK_LOCAL_AI',
    });

    expect(cancelledState.bookings).toHaveLength(0);
    expect(cancelledState.revision).toBe(1);
  });
});

// ─────────────────────────────────────────────────
// BACKEND PREPARATION & ENDPOINT RESTRICTION
// ─────────────────────────────────────────────────

describe('Phase 4.5A: Backend Preparation & Endpoint Invariant', () => {
  it('8. cancellation creation/confirmation endpoints do NOT exist in Phase 4.5A', async () => {
    const res1 = await handleFlightApiRequest({
      method: 'POST',
      url: '/api/flights/orders/ord_123/cancellations',
      accessToken: 'dummy_token',
    });
    expect(res1).toBeNull();

    const res2 = await handleFlightApiRequest({
      method: 'POST',
      url: '/api/flights/orders/ord_123/cancel',
      accessToken: 'dummy_token',
    });
    expect(res2).toBeNull();

    const res3 = await handleFlightApiRequest({
      method: 'POST',
      url: '/air/order_cancellations',
      accessToken: 'dummy_token',
    });
    expect(res3).toBeNull();
  });

  it('9. no cancellation request is accidentally made during normal order retrieval', async () => {
    const capturedRequests = [];
    const mockFetch = vi.fn().mockImplementation(async (url, init) => {
      capturedRequests.push({ url, method: init?.method || 'GET' });
      return {
        ok: true,
        status: 200,
        json: async () => ({
          data: {
            id: 'ord_get_only',
            available_actions: ['cancel'],
            payment_status: { paid: true },
          },
        }),
      };
    });

    const result = await getDuffelOrder('ord_get_only', {
      accessToken: 'test_token',
      fetchImpl: mockFetch,
    });

    expect(result.success).toBe(true);
    expect(capturedRequests).toHaveLength(1);
    expect(capturedRequests[0].method).toBe('GET');
    expect(capturedRequests[0].url).toBe('https://api.duffel.com/air/orders/ord_get_only');
    expect(capturedRequests[0].url).not.toContain('order_cancellations');
  });

  it('10. access token is never exposed in normalized order or error payloads', async () => {
    const secret = 'duffel_test_VERY_SECRET_CANCELLATION_TOKEN_777';
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        data: {
          id: 'ord_sec_check',
          available_actions: ['cancel'],
        },
      }),
    });

    const res = await handleFlightApiRequest({
      method: 'GET',
      url: '/api/flights/orders/ord_sec_check',
      accessToken: secret,
      fetchImpl: mockFetch,
    });

    const serialized = JSON.stringify(res);
    expect(serialized).not.toContain(secret);
    expect(res.payload.order.canCancel).toBe(true);
  });
});

// ─────────────────────────────────────────────────
// FRONTEND UI & SAFEGUARDS
// ─────────────────────────────────────────────────

describe('Phase 4.5A: Frontend Cancellation Readiness & Safeguards', () => {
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
          React.createElement(ConfirmDialog),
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

  function renderBookingsPage(initialBookings) {
    localStorage.setItem(BOOKINGS_STORAGE_KEY, JSON.stringify(initialBookings));
    return render(
      React.createElement(
        MemoryRouter,
        { initialEntries: ['/bookings'] },
        React.createElement(
          UiProvider,
          null,
          React.createElement(ConfirmDialog),
          React.createElement(
            BookingsProvider,
            null,
            React.createElement(
              Routes,
              null,
              React.createElement(Route, {
                path: '/bookings',
                element: React.createElement(BookingsPage),
              })
            )
          )
        )
      )
    );
  }

  it('displays "Cancellation Available" badge on BookingDetailsPage when canCancel = true', async () => {
    const duffelBooking = {
      id: 'BK_ELIGIBLE_UI',
      isDuffelTestOrder: true,
      duffelOrderId: 'ord_eligible_ui',
      passengerName: 'Aarav Sharma',
      airline: 'Duffel Airways',
      flightNumber: 'ZZ-101',
      price: 6000,
      status: 'Confirmed',
    };

    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        success: true,
        order: {
          id: 'ord_eligible_ui',
          status: 'Confirmed',
          providerStatus: 'confirmed',
          canCancel: true,
          availableActions: ['cancel'],
        },
      }),
    });

    renderBookingDetails('BK_ELIGIBLE_UI', [duffelBooking]);

    await waitFor(() => {
      expect(screen.getByText('Cancellation Available')).toBeInTheDocument();
    });
  });

  it('displays "Non-cancellable" badge on BookingDetailsPage when canCancel = false', async () => {
    const duffelBooking = {
      id: 'BK_INELIGIBLE_UI',
      isDuffelTestOrder: true,
      duffelOrderId: 'ord_ineligible_ui',
      passengerName: 'Rohit Verma',
      airline: 'IndiGo Express',
      flightNumber: '6E-2041',
      price: 4500,
      status: 'Confirmed',
    };

    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        success: true,
        order: {
          id: 'ord_ineligible_ui',
          status: 'Confirmed',
          providerStatus: 'confirmed',
          canCancel: false,
          availableActions: ['update'],
        },
      }),
    });

    renderBookingDetails('BK_INELIGIBLE_UI', [duffelBooking]);

    await waitFor(() => {
      expect(screen.getByText('Non-cancellable')).toBeInTheDocument();
    });
  });

  it('clicking Cancel on BookingDetailsPage for non-cancellable Duffel order shows informational modal and does NOT delete booking', async () => {
    const duffelBooking = {
      id: 'BK_PROTECTED_01',
      isDuffelTestOrder: true,
      duffelOrderId: 'ord_protected_01',
      passengerName: 'Aarav Sharma',
      airline: 'Duffel Airways',
      flightNumber: 'ZZ-101',
      price: 6000,
      status: 'Confirmed',
      canCancel: false,
    };

    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        success: true,
        order: {
          id: 'ord_protected_01',
          canCancel: false,
          availableActions: ['update'],
        },
      }),
    });

    renderBookingDetails('BK_PROTECTED_01', [duffelBooking]);

    const cancelBtn = screen.getByRole('button', { name: /Cancel/i });
    fireEvent.click(cancelBtn);

    // Modal informing user that direct cancellation is not supported in this phase
    await waitFor(() => {
      expect(screen.getByText('Duffel Order Cancellation')).toBeInTheDocument();
      expect(
        screen.getByText(/Direct online cancellation for Duffel test orders is not supported in this phase/i)
      ).toBeInTheDocument();
    });

    // Dismiss the modal
    const understoodBtn = screen.getByRole('button', { name: /Understood/i });
    fireEvent.click(understoodBtn);

    // Booking remains intact
    expect(screen.getByText('Aarav Sharma')).toBeInTheDocument();
    expect(screen.getByText('ZZ-101')).toBeInTheDocument();
  });

  it('clicking Cancel on BookingsPage for Duffel order shows informational modal and does NOT delete booking', async () => {
    const duffelBooking = {
      id: 'BK_PROTECTED_LIST',
      isDuffelTestOrder: true,
      duffelOrderId: 'ord_protected_list',
      passengerName: 'Priya Patel',
      airline: 'Duffel Airways',
      flightNumber: 'ZZ-202',
      price: 7000,
      status: 'Confirmed',
    };

    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ success: false }),
    });

    renderBookingsPage([duffelBooking]);

    const cancelBtn = screen.getByRole('button', { name: /Cancel/i });
    fireEvent.click(cancelBtn);

    await waitFor(() => {
      expect(screen.getByText('Duffel Order Cancellation')).toBeInTheDocument();
    });

    const understoodBtn = screen.getByRole('button', { name: /Understood/i });
    fireEvent.click(understoodBtn);

    // Booking is still listed
    expect(screen.getByText('Priya Patel')).toBeInTheDocument();
  });
});
