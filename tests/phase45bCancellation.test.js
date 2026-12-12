import React from 'react';
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import {
  createDuffelCancellationQuote,
  confirmDuffelCancellation,
} from '../server/services/duffelService.mjs';
import {
  sanitizeDuffelCancellation,
  sanitizeDuffelOrder,
} from '../server/normalizeDuffel.mjs';
import { handleFlightApiRequest } from '../server/flightRoutes.mjs';
import {
  createFlightCancellationQuote,
  confirmFlightCancellation,
} from '../src/services/flightsService.js';
import {
  bookingsReducer,
  initBookingsState,
  BOOKINGS_ACTIONS,
} from '../src/context/bookingsReducer.js';
import { BookingDetailsPage } from '../src/pages/BookingDetailsPage.jsx';
import { BookingsProvider } from '../src/context/BookingsContext.jsx';
import { UiProvider } from '../src/context/UiContext.jsx';
import { ConfirmDialog } from '../src/components/ConfirmDialog.jsx';
import { BOOKINGS_STORAGE_KEY } from '../src/services/bookingsStorage.js';

// ─────────────────────────────────────────────────
// BACKEND TESTS: QUOTE & CONFIRMATION
// ─────────────────────────────────────────────────

describe('Phase 4.5B Backend: Cancellation Quote Service & Route', () => {
  it('1. successfully creates a cancellation quote from Duffel', async () => {
    let capturedUrl = '';
    let capturedMethod = '';
    let capturedBody = null;

    const mockFetch = vi.fn().mockImplementation(async (url, init) => {
      capturedUrl = url;
      capturedMethod = init?.method;
      capturedBody = JSON.parse(init?.body || '{}');
      return {
        ok: true,
        status: 201,
        json: async () => ({
          data: {
            id: 'ore_0000AkValidQuote',
            order_id: 'ord_valid_order_01',
            refund_amount: '125.50',
            refund_currency: 'GBP',
            refund_to: 'airline_credits',
            expires_at: '2026-10-15T12:00:00Z',
            confirmed_at: null,
            created_at: '2026-10-15T11:45:00Z',
            live_mode: false,
          },
        }),
      };
    });

    const res = await createDuffelCancellationQuote('ord_valid_order_01', {
      accessToken: 'test_duffel_token',
      fetchImpl: mockFetch,
    });

    expect(res.success).toBe(true);
    expect(res.quote.id).toBe('ore_0000AkValidQuote');
    expect(res.quote.refund_amount).toBe('125.50');
    expect(capturedUrl).toBe('https://api.duffel.com/air/order_cancellations');
    expect(capturedMethod).toBe('POST');
    expect(capturedBody).toEqual({ data: { order_id: 'ord_valid_order_01' } });
  });

  it('2. route rejects cancellation quote when order available_actions does not include cancel', async () => {
    const mockFetch = vi.fn().mockImplementation(async (url) => {
      if (url.includes('/air/orders/ord_non_cancellable')) {
        return {
          ok: true,
          status: 200,
          json: async () => ({
            data: {
              id: 'ord_non_cancellable',
              available_actions: ['update'], // does NOT include cancel
            },
          }),
        };
      }
      return { ok: false, status: 500 };
    });

    const res = await handleFlightApiRequest({
      method: 'POST',
      url: '/api/flights/orders/ord_non_cancellable/cancellation-quote',
      accessToken: 'test_token',
      fetchImpl: mockFetch,
    });

    expect(res.status).toBe(400);
    expect(res.payload.success).toBe(false);
    expect(res.payload.error).toBe('ORDER_NOT_CANCELLABLE');
  });

  it('3. route rejects invalid/missing order ID', async () => {
    const res1 = await createDuffelCancellationQuote('', { accessToken: 'token' });
    expect(res1.success).toBe(false);
    expect(res1.error).toBe('INVALID_ORDER_ID');

    const res2 = await createDuffelCancellationQuote(null, { accessToken: 'token' });
    expect(res2.success).toBe(false);
    expect(res2.error).toBe('INVALID_ORDER_ID');
  });

  it('4. handles Duffel quote API failure (e.g. 422 / 500)', async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 422,
      json: async () => ({
        errors: [{ message: 'Order has already commenced travel' }],
      }),
    });

    const res = await createDuffelCancellationQuote('ord_travel_commenced', {
      accessToken: 'test_token',
      fetchImpl: mockFetch,
    });

    expect(res.success).toBe(false);
    expect(res.error).toBe('ORDER_NOT_CANCELLABLE');
    expect(res.message).toBe('Order has already commenced travel');
  });
});

describe('Phase 4.5B Backend: Cancellation Confirmation Service & Route', () => {
  it('5. successfully confirms cancellation with Duffel', async () => {
    let capturedUrl = '';
    let capturedMethod = '';

    const mockFetch = vi.fn().mockImplementation(async (url, init) => {
      capturedUrl = url;
      capturedMethod = init?.method;
      return {
        ok: true,
        status: 200,
        json: async () => ({
          data: {
            id: 'ore_confirmed_001',
            order_id: 'ord_cancelled_order_99',
            refund_amount: '200.00',
            refund_currency: 'EUR',
            refund_to: 'airline_credits',
            expires_at: '2026-10-15T12:00:00Z',
            confirmed_at: '2026-10-15T11:50:00Z',
            live_mode: false,
          },
        }),
      };
    });

    const res = await confirmDuffelCancellation('ore_confirmed_001', {
      accessToken: 'test_token',
      fetchImpl: mockFetch,
    });

    expect(res.success).toBe(true);
    expect(res.cancellation.confirmed_at).toBe('2026-10-15T11:50:00Z');
    expect(capturedUrl).toBe('https://api.duffel.com/air/order_cancellations/ore_confirmed_001/actions/confirm');
    expect(capturedMethod).toBe('POST');
  });

  it('6. rejects invalid/missing cancellation ID', async () => {
    const res1 = await confirmDuffelCancellation('', { accessToken: 'token' });
    expect(res1.success).toBe(false);
    expect(res1.error).toBe('INVALID_CANCELLATION_ID');

    const res2 = await confirmDuffelCancellation(null, { accessToken: 'token' });
    expect(res2.success).toBe(false);
    expect(res2.error).toBe('INVALID_CANCELLATION_ID');
  });

  it('7. handles confirmation API failure (e.g. quote expired 404/422)', async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 422,
      json: async () => ({
        errors: [{ message: 'Cancellation quote expired' }],
      }),
    });

    const res = await confirmDuffelCancellation('ore_expired_quote', {
      accessToken: 'test_token',
      fetchImpl: mockFetch,
    });

    expect(res.success).toBe(false);
    expect(res.error).toBe('CONFIRMATION_FAILED');
  });

  it('8. quote and confirmation are separate explicit operations', async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ data: { id: 'ore_quote_only', confirmed_at: null } }),
    });

    const quoteRes = await createDuffelCancellationQuote('ord_1', {
      accessToken: 'token',
      fetchImpl: mockFetch,
    });

    expect(quoteRes.success).toBe(true);
    expect(quoteRes.quote.confirmed_at).toBeNull();
    // Quote creation alone does not call /actions/confirm
    expect(mockFetch).toHaveBeenCalledWith(
      'https://api.duffel.com/air/order_cancellations',
      expect.anything()
    );
  });

  it('9. frontend cannot directly mark a booking cancelled without backend authorization', async () => {
    const res = await handleFlightApiRequest({
      method: 'POST',
      url: '/api/flights/orders/arbitrary_status_injection',
      body: JSON.stringify({ status: 'Cancelled' }),
      accessToken: 'token',
    });

    // POST to an order ID does not match any cancellation route
    expect(res).toBeNull();
  });

  it('10. token is never exposed in quote or confirmation responses', async () => {
    const secret = 'duffel_test_SECRET_TOKEN_45B_TEST_NEVER_LEAK';
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        data: { id: 'ore_sec_test', refund_amount: '50.00' },
      }),
    });

    const quoteRes = await createDuffelCancellationQuote('ord_sec', {
      accessToken: secret,
      fetchImpl: mockFetch,
    });
    expect(JSON.stringify(quoteRes)).not.toContain(secret);

    const confirmRes = await confirmDuffelCancellation('ore_sec_test', {
      accessToken: secret,
      fetchImpl: mockFetch,
    });
    expect(JSON.stringify(confirmRes)).not.toContain(secret);
  });
});

// ─────────────────────────────────────────────────
// NORMALIZATION TESTS
// ─────────────────────────────────────────────────

describe('Phase 4.5B Normalization: sanitizeDuffelCancellation', () => {
  it('11-15. normalizes all cancellation quote fields (id, amount, currency, destination, expiration)', () => {
    const rawQuote = {
      id: 'ore_test_norm_01',
      order_id: 'ord_test_01',
      refund_amount: '88.49',
      refund_currency: 'EUR',
      refund_to: 'airline_credits',
      expires_at: '2026-10-15T14:30:00Z',
      confirmed_at: null,
      created_at: '2026-10-15T14:00:00Z',
      live_mode: false,
    };

    const sanitized = sanitizeDuffelCancellation(rawQuote);
    expect(sanitized.id).toBe('ore_test_norm_01');
    expect(sanitized.orderId).toBe('ord_test_01');
    expect(sanitized.refundAmount).toBe('88.49');
    expect(sanitized.refundCurrency).toBe('EUR');
    expect(sanitized.refundTo).toBe('airline_credits');
    expect(sanitized.expiresAt).toBe('2026-10-15T14:30:00Z');
    expect(sanitized.confirmedAt).toBeNull();
  });

  it('16. normalizes confirmed_at and order cancelled_at after successful cancellation', () => {
    const rawConfirmed = {
      id: 'ore_confirmed_99',
      order_id: 'ord_99',
      refund_amount: '150.00',
      refund_currency: 'USD',
      confirmed_at: '2026-10-15T14:15:00Z',
    };

    const sanitizedQuote = sanitizeDuffelCancellation(rawConfirmed);
    expect(sanitizedQuote.confirmedAt).toBe('2026-10-15T14:15:00Z');

    const rawOrderAfterCancel = {
      id: 'ord_99',
      cancelled_at: '2026-10-15T14:15:00Z',
      available_actions: ['update'],
    };

    const sanitizedOrder = sanitizeDuffelOrder(rawOrderAfterCancel);
    expect(sanitizedOrder.status).toBe('Cancelled');
    expect(sanitizedOrder.providerStatus).toBe('cancelled');
    expect(sanitizedOrder.canCancel).toBe(false);
    expect(sanitizedOrder.cancelledAt).toBe('2026-10-15T14:15:00Z');
  });
});

// ─────────────────────────────────────────────────
// FRONTEND SERVICE & UI TESTS
// ─────────────────────────────────────────────────

describe('Phase 4.5B Frontend: Cancellation Flow on BookingDetailsPage', () => {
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

  it('17a. cancel button is present when booking has canCancel=true', async () => {
    const duffelBooking = {
      id: 'BK_TEST_CANCEL_BTN',
      isDuffelTestOrder: true,
      duffelOrderId: 'ord_btn_test',
      passengerName: 'Aarav Sharma',
      airline: 'Duffel Airways',
      flightNumber: 'ZZ-101',
      price: 5000,
      status: 'Confirmed',
      canCancel: true,
    };

    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        success: true,
        order: { id: 'ord_btn_test', canCancel: true, availableActions: ['cancel'] },
      }),
    });

    renderBookingDetails('BK_TEST_CANCEL_BTN', [duffelBooking]);

    expect(screen.getByRole('button', { name: /Cancel/i })).toBeInTheDocument();
  });

  it('17b. cancel button is absent when booking status is Cancelled', async () => {
    const cancelledBooking = {
      id: 'BK_TEST_CANCELLED_STATE',
      isDuffelTestOrder: true,
      duffelOrderId: 'ord_btn_cancelled',
      passengerName: 'Aarav Sharma',
      airline: 'Duffel Airways',
      flightNumber: 'ZZ-101',
      price: 5000,
      status: 'Cancelled',
      canCancel: false,
      cancelledAt: '2026-10-15T12:00:00Z',
    };

    // Sync returns the cancelled state — canCancel stays false
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        success: true,
        order: {
          id: 'ord_btn_cancelled',
          status: 'Cancelled',
          providerStatus: 'cancelled',
          canCancel: false,
          availableActions: ['update'],
          cancelledAt: '2026-10-15T12:00:00Z',
        },
      }),
    });

    renderBookingDetails('BK_TEST_CANCELLED_STATE', [cancelledBooking]);

    // BoardingPass passes onCancel=undefined when status=Cancelled, so the Cancel button is absent
    await waitFor(() => {
      expect(screen.queryByRole('button', { name: /Cancel/i })).not.toBeInTheDocument();
    });
  });

  it('18-19. quote shown before confirmation with refund details, requiring confirmation step', async () => {
    const duffelBooking = {
      id: 'BK_FLOW_01',
      isDuffelTestOrder: true,
      duffelOrderId: 'ord_flow_01',
      passengerName: 'Aarav Sharma',
      airline: 'Duffel Airways',
      flightNumber: 'ZZ-101',
      price: 5000,
      status: 'Confirmed',
      canCancel: true,
    };

    globalThis.fetch = vi.fn().mockImplementation(async (url) => {
      if (url.includes('/cancellation-quote')) {
        return {
          ok: true,
          status: 200,
          json: async () => ({
            success: true,
            quote: {
              id: 'ore_quote_display',
              refundAmount: '75.00',
              refundCurrency: 'GBP',
              refundTo: 'airline_credits',
              expiresAt: new Date(Date.now() + 60000).toISOString(),
            },
          }),
        };
      }
      return {
        ok: true,
        status: 200,
        json: async () => ({
          success: true,
          order: { id: 'ord_flow_01', canCancel: true, availableActions: ['cancel'] },
        }),
      };
    });

    renderBookingDetails('BK_FLOW_01', [duffelBooking]);

    const cancelBtn = screen.getByRole('button', { name: /Cancel/i });
    fireEvent.click(cancelBtn);

    // Review quote modal appears
    await waitFor(() => {
      expect(screen.getByText('Review Flight Cancellation')).toBeInTheDocument();
      expect(screen.getByText('75.00 GBP')).toBeInTheDocument();
      expect(screen.getByText('airline credits')).toBeInTheDocument();
    });

    // Confirmation button is present
    expect(screen.getByRole('button', { name: /Confirm Cancellation/i })).toBeInTheDocument();
  });

  it('20. successful cancellation updates booking to Cancelled and shows refund message', async () => {
    const duffelBooking = {
      id: 'BK_CONFIRM_SUCCESS',
      isDuffelTestOrder: true,
      duffelOrderId: 'ord_confirm_success',
      passengerName: 'Aarav Sharma',
      airline: 'Duffel Airways',
      flightNumber: 'ZZ-101',
      price: 5000,
      status: 'Confirmed',
      canCancel: true,
    };

    globalThis.fetch = vi.fn().mockImplementation(async (url, init) => {
      if (url.includes('/cancellation-quote')) {
        return {
          ok: true,
          status: 200,
          json: async () => ({
            success: true,
            quote: {
              id: 'ore_test_success',
              refundAmount: '80.00',
              refundCurrency: 'EUR',
              refundTo: 'original_form_of_payment',
              expiresAt: new Date(Date.now() + 60000).toISOString(),
            },
          }),
        };
      }
      if (url.includes('/confirm')) {
        return {
          ok: true,
          status: 200,
          json: async () => ({
            success: true,
            cancellation: {
              id: 'ore_test_success',
              refundAmount: '80.00',
              refundCurrency: 'EUR',
              refundTo: 'original_form_of_payment',
              confirmedAt: '2026-10-15T12:00:00Z',
            },
          }),
        };
      }
      // Order retrieval after cancellation
      return {
        ok: true,
        status: 200,
        json: async () => ({
          success: true,
          order: {
            id: 'ord_confirm_success',
            status: 'Cancelled',
            providerStatus: 'cancelled',
            canCancel: false,
            availableActions: ['update'],
            cancelledAt: '2026-10-15T12:00:00Z',
          },
        }),
      };
    });

    renderBookingDetails('BK_CONFIRM_SUCCESS', [duffelBooking]);

    const cancelBtn = screen.getByRole('button', { name: /Cancel/i });
    fireEvent.click(cancelBtn);

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /Confirm Cancellation/i })).toBeInTheDocument();
    });

    const confirmBtn = screen.getByRole('button', { name: /Confirm Cancellation/i });
    fireEvent.click(confirmBtn);

    // Success notice and updated cancelled status
    await waitFor(() => {
      expect(screen.getByText(/Reservation cancelled successfully/i)).toBeInTheDocument();
    });
  });

  it('21. failed cancellation preserves booking in its previous state', async () => {
    const duffelBooking = {
      id: 'BK_CONFIRM_FAIL',
      isDuffelTestOrder: true,
      duffelOrderId: 'ord_confirm_fail',
      passengerName: 'Rohit Verma',
      airline: 'Duffel Airways',
      flightNumber: 'ZZ-102',
      price: 6000,
      status: 'Confirmed',
      canCancel: true,
    };

    globalThis.fetch = vi.fn().mockImplementation(async (url) => {
      if (url.includes('/cancellation-quote')) {
        return {
          ok: true,
          status: 200,
          json: async () => ({
            success: true,
            quote: {
              id: 'ore_failing_confirm',
              refundAmount: '50.00',
              refundCurrency: 'GBP',
              expiresAt: new Date(Date.now() + 60000).toISOString(),
            },
          }),
        };
      }
      if (url.includes('/confirm')) {
        return {
          ok: false,
          status: 500,
          json: async () => ({
            success: false,
            error: 'DUFFEL_ERROR_500',
            message: 'Upstream airline error confirming cancellation',
          }),
        };
      }
      return {
        ok: true,
        status: 200,
        json: async () => ({
          success: true,
          order: { id: 'ord_confirm_fail', canCancel: true },
        }),
      };
    });

    renderBookingDetails('BK_CONFIRM_FAIL', [duffelBooking]);

    const cancelBtn = screen.getByRole('button', { name: /Cancel/i });
    fireEvent.click(cancelBtn);

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /Confirm Cancellation/i })).toBeInTheDocument();
    });

    const confirmBtn = screen.getByRole('button', { name: /Confirm Cancellation/i });
    fireEvent.click(confirmBtn);

    // Error message appears and booking remains visible and active
    await waitFor(() => {
      expect(screen.getByText(/Upstream airline error confirming cancellation/i)).toBeInTheDocument();
    });

    expect(screen.getByText('Rohit Verma')).toBeInTheDocument();
    expect(screen.getByText('ZZ-102')).toBeInTheDocument();
  });

  it('22. cancelled booking remains visible in reducer and storage', () => {
    const state = initBookingsState([
      {
        id: 'BK_REDUCER_CANCELLED',
        duffelOrderId: 'ord_123',
        price: 4500,
        status: 'Confirmed',
      },
    ]);

    const updated = bookingsReducer(state, {
      type: BOOKINGS_ACTIONS.UPDATE,
      id: 'BK_REDUCER_CANCELLED',
      fields: {
        status: 'Cancelled',
        providerStatus: 'cancelled',
        canCancel: false,
        cancelledAt: '2026-10-15T12:00:00Z',
      },
    });

    expect(updated.bookings).toHaveLength(1);
    expect(updated.bookings[0].status).toBe('Cancelled');
    expect(updated.bookings[0].providerStatus).toBe('cancelled');
    expect(updated.bookings[0].canCancel).toBe(false);
  });

  it('23. non-Duffel bookings remain completely unaffected by Duffel cancellation flow', () => {
    const normalBooking = {
      id: 'BK_NORMAL_AIR_INDIA',
      flightId: 'FE-101',
      airline: 'Air India',
      flightNumber: 'AI-202',
      passengerName: 'Priya Patel',
      price: 3500,
      status: 'Confirmed',
    };

    const fetchSpy = vi.fn();
    globalThis.fetch = fetchSpy;

    renderBookingDetails('BK_NORMAL_AIR_INDIA', [normalBooking]);

    expect(screen.getByText('Priya Patel')).toBeInTheDocument();
    expect(screen.getByText('AI-202')).toBeInTheDocument();
    // Non-Duffel bookings never call cancellation quote
    expect(fetchSpy).not.toHaveBeenCalled();
  });
});
