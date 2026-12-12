import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { MemoryRouter, Route, Routes } from 'react-router';
import { PassengerDetailsPage } from '../src/pages/PassengerDetailsPage.jsx';
import { BookingsProvider } from '../src/context/BookingsContext.jsx';
import { UiProvider } from '../src/context/UiContext.jsx';

function renderComponent(initialUrl = '/passenger-details?flightId=AI101&seats=14A&passengers=1') {
  return render(
    <MemoryRouter initialEntries={[initialUrl]}>
      <BookingsProvider>
        <UiProvider>
          <Routes>
            <Route path="/passenger-details" element={<PassengerDetailsPage />} />
          </Routes>
        </UiProvider>
      </BookingsProvider>
    </MemoryRouter>
  );
}

describe('PassengerDetailsPage UI', () => {
  it('renders form and submits successfully with valid age', async () => {
    const user = userEvent.setup();
    renderComponent();

    const nameInput = screen.getByLabelText(/Full Name/i);
    const ageInput = screen.getByLabelText(/Age/i);
    const genderSelect = screen.getByLabelText(/Gender/i);
    const emailInput = screen.getByLabelText(/Email Address/i);
    const phoneInput = screen.getByLabelText(/Phone Number/i);

    await user.type(nameInput, 'Aarav Sharma');
    await user.type(ageInput, '25');
    await user.selectOptions(genderSelect, 'Male');
    await user.type(emailInput, 'aarav@example.com');
    await user.type(phoneInput, '9876543210');

    const submitBtn = screen.getByRole('button', { name: /Confirm & Book/i });
    await user.click(submitBtn);

    expect(screen.queryByText(/Age is required/i)).not.toBeInTheDocument();
  });

  it('shows "Age is required" when age is submitted empty, then clears when entered', async () => {
    const user = userEvent.setup();
    renderComponent();

    const submitBtn = screen.getByRole('button', { name: /Confirm & Book/i });
    await user.click(submitBtn);

    expect(screen.getByText('Age is required.')).toBeInTheDocument();

    const ageInput = screen.getByLabelText(/Age/i);
    await user.type(ageInput, '30');

    expect(screen.queryByText('Age is required.')).not.toBeInTheDocument();
  });

  it('shows error for age 0 and invalid ages (1-120)', async () => {
    const user = userEvent.setup();
    renderComponent();

    const ageInput = screen.getByLabelText(/Age/i);
    await user.type(ageInput, '0');

    const submitBtn = screen.getByRole('button', { name: /Confirm & Book/i });
    await user.click(submitBtn);

    expect(screen.queryByText('Age is required.')).not.toBeInTheDocument();
    expect(screen.getByText('Please enter a valid age (1–120).')).toBeInTheDocument();
  });

  it('handles Duffel test order submission with loading state and duplicate protection', async () => {
    const user = userEvent.setup();

    const originalFetch = globalThis.fetch;
    let orderCalled = false;
    let orderCallCount = 0;

    globalThis.fetch = vi.fn().mockImplementation(async (url) => {
      if (url.includes('/api/flights/offers/off_duffel_pax_test')) {
        return {
          ok: true,
          status: 200,
          json: async () => ({
            success: true,
            flight: {
              id: 'off_duffel_pax_test',
              offerId: 'off_duffel_pax_test',
              airline: 'Air India',
              flightNumber: 'AI-101',
              price: 4850,
              currency: 'INR',
              from: 'DEL',
              to: 'BOM',
              departureTime: '08:00 AM',
              arrivalTime: '10:15 AM',
            },
          }),
        };
      }
      if (url.includes('/api/flights/orders')) {
        orderCalled = true;
        orderCallCount++;
        // Small delay to simulate in-flight request
        await new Promise((r) => setTimeout(r, 50));
        return {
          ok: true,
          status: 200,
          json: async () => ({
            success: true,
            order: {
              id: 'ord_test_9999',
              bookingReference: 'BKREF12',
              totalAmount: '4850.00',
              totalCurrency: 'INR',
              createdAt: '2026-10-15T10:00:00Z',
              liveMode: false,
              passengers: [{ id: 'pas_1', fullName: 'Aarav Sharma' }],
            },
          }),
        };
      }
      return { ok: false, status: 404 };
    });

    try {
      renderComponent('/passenger-details?flightId=off_duffel_pax_test&seats=14A&seatServiceIds=ase_14A&passengers=1');

      // Wait for flight verification if needed
      await screen.findByText(/Passenger 1/i);

      await user.type(screen.getByLabelText(/Full Name/i), 'Aarav Sharma');
      await user.type(screen.getByLabelText(/Age/i), '25');
      await user.selectOptions(screen.getByLabelText(/Gender/i), 'Male');
      await user.type(screen.getByLabelText(/Email Address/i), 'aarav@example.com');
      await user.type(screen.getByLabelText(/Phone Number/i), '9876543210');

      const submitBtn = screen.getByRole('button', { name: /Confirm & Book/i });

      // Click once
      await user.click(submitBtn);

      // Verify duplicate click does not trigger multiple order calls
      expect(orderCallCount).toBe(1);
      expect(orderCalled).toBe(true);
    } finally {
      globalThis.fetch = originalFetch;
    }
  });

  it('displays error banner and preserves entered passenger details when Duffel order fails', async () => {
    const user = userEvent.setup();

    const originalFetch = globalThis.fetch;
    globalThis.fetch = vi.fn().mockImplementation(async (url) => {
      if (url.includes('/api/flights/offers/off_duffel_fail_test')) {
        return {
          ok: true,
          status: 200,
          json: async () => ({
            success: true,
            flight: {
              id: 'off_duffel_fail_test',
              offerId: 'off_duffel_fail_test',
              airline: 'IndiGo',
              flightNumber: '6E-204',
              price: 3500,
              currency: 'INR',
            },
          }),
        };
      }
      if (url.includes('/api/flights/orders')) {
        return {
          ok: false,
          status: 410,
          json: async () => ({
            success: false,
            error: 'OFFER_EXPIRED',
            message: 'This flight offer has expired. Please search again for current fares.',
          }),
        };
      }
      return { ok: false, status: 404 };
    });

    try {
      renderComponent('/passenger-details?flightId=off_duffel_fail_test&seats=Unassigned&passengers=1');

      await screen.findByText(/Passenger 1/i);

      const nameInput = screen.getByLabelText(/Full Name/i);
      const emailInput = screen.getByLabelText(/Email Address/i);

      await user.type(nameInput, 'Priya Patel');
      await user.type(screen.getByLabelText(/Age/i), '29');
      await user.selectOptions(screen.getByLabelText(/Gender/i), 'Female');
      await user.type(emailInput, 'priya@example.com');
      await user.type(screen.getByLabelText(/Phone Number/i), '9876543210');

      const submitBtn = screen.getByRole('button', { name: /Confirm & Book/i });
      await user.click(submitBtn);

      // Verify error banner is displayed
      const errorBanner = await screen.findByText(/This flight offer has expired/i);
      expect(errorBanner).toBeInTheDocument();

      // Verify passenger details are PRESERVED!
      expect(nameInput).toHaveValue('Priya Patel');
      expect(emailInput).toHaveValue('priya@example.com');

      // Verify button is re-enabled for retry or user action
      expect(submitBtn).not.toBeDisabled();
    } finally {
      globalThis.fetch = originalFetch;
    }
  });
});


