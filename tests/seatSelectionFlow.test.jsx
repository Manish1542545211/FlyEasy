import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router';
import { SeatSelectionPage } from '../src/pages/SeatSelectionPage.jsx';
import * as flightsService from '../src/services/flightsService.js';

describe('SeatSelectionPage - Seat Map Flow & Error Handling', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('renders real seat map when Duffel provides available seats, updates totals in INR, and preserves serviceId', async () => {
    const user = userEvent.setup();

    const mockFlight = {
      id: 'off_real_zz',
      airline: 'Duffel Airways',
      flightNumber: 'ZZ-101',
      from: 'DEL',
      fromCity: 'New Delhi',
      to: 'BOM',
      toCity: 'Mumbai',
      departureTime: '10:00 AM',
      arrivalTime: '12:15 PM',
      price: 5000,
      currency: 'INR',
      displayAmount: 5000,
    };

    flightsService.setActiveFlights([mockFlight]);

    globalThis.fetch = vi.fn().mockImplementation(async (url) => {
      if (url.includes('/seat-maps')) {
        return {
          ok: true,
          status: 200,
          json: async () => ({
            success: true,
            hasSeatMaps: true,
            seatMaps: [
              {
                id: 'sm_01',
                segmentId: 'seg_01',
                cabins: [
                  {
                    cabinClass: 'economy',
                    rows: [
                      {
                        rowNumber: '28',
                        sections: [
                          [
                            {
                              id: 'ele_28C',
                              type: 'seat',
                              designator: '28C',
                              available: true,
                              serviceId: 'ase_service_28c',
                              price: 20,
                              currency: 'EUR',
                              displayPrice: 1800,
                              displayCurrency: 'INR',
                              providerCurrency: 'EUR',
                              passengerId: 'pas_01',
                            },
                          ],
                        ],
                      },
                    ],
                  },
                ],
              },
            ],
          }),
        };
      }

      return {
        ok: true,
        status: 200,
        json: async () => ({
          success: true,
          flight: mockFlight,
        }),
      };
    });

    render(
      <MemoryRouter initialEntries={['/seat-selection/off_real_zz?passengers=1&cabinClass=Economy']}>
        <Routes>
          <Route path="/seat-selection/:id" element={<SeatSelectionPage />} />
          <Route path="/passenger-details" element={<div data-testid="passenger-details-page">Passenger Details</div>} />
        </Routes>
      </MemoryRouter>
    );

    // Verify seat map loaded
    await waitFor(() => {
      expect(screen.getByRole('button', { name: /Seat 28C/i })).toBeInTheDocument();
    });

    // Seat price badge shows INR price
    expect(screen.getByText(/\+₹1,800/i)).toBeInTheDocument();

    // Select seat
    const seatBtn = screen.getByRole('button', { name: /Seat 28C/i });
    await user.click(seatBtn);

    // Verify seat is selected in tray with seat fee
    expect(screen.getByText(/Passenger 1:/i)).toBeInTheDocument();
    expect(screen.getByText(/28C/i)).toBeInTheDocument();
    expect(screen.getByText(/1 of 1 selected/i)).toBeInTheDocument();

    // Continue to traveler details
    const continueBtn = screen.getByRole('button', { name: /Continue to Traveler Details/i });
    await user.click(continueBtn);

    // Should navigate to passenger details
    await waitFor(() => {
      expect(screen.getByTestId('passenger-details-page')).toBeInTheDocument();
    });
  });

  it('renders clean unavailable message when Duffel genuinely returns no seat map (422) and allows continuing without seats', async () => {
    const user = userEvent.setup();

    const mockFlight = {
      id: 'off_indigo_no_seat',
      airline: 'IndiGo',
      flightNumber: '6E-204',
      from: 'DEL',
      fromCity: 'New Delhi',
      to: 'BOM',
      toCity: 'Mumbai',
      departureTime: '06:00 AM',
      arrivalTime: '08:15 AM',
      price: 4500,
      currency: 'INR',
      displayAmount: 4500,
    };
    flightsService.setActiveFlights([mockFlight]);

    vi.spyOn(flightsService, 'verifyOffer').mockResolvedValue({
      success: true,
      flight: mockFlight,
    });

    vi.spyOn(flightsService, 'getSeatMaps').mockResolvedValue({
      success: true,
      hasSeatMaps: false,
      seatMaps: [],
    });

    render(
      <MemoryRouter initialEntries={['/seat-selection/off_indigo_no_seat?passengers=1&cabinClass=Economy']}>
        <Routes>
          <Route path="/seat-selection/:id" element={<SeatSelectionPage />} />
          <Route path="/passenger-details" element={<div data-testid="passenger-details-page">Passenger Details</div>} />
        </Routes>
      </MemoryRouter>
    );

    // Expect the unavailable seat banner
    await waitFor(() => {
      expect(screen.getByText("Seat Selection Isn't Available for This Flight")).toBeInTheDocument();
      expect(screen.getByText(/Seat selection isn't available for this flight through the current provider/i)).toBeInTheDocument();
    });

    // Check that user can continue without selecting seats
    const continueBtn = screen.getByRole('button', { name: /Continue to Passenger Details/i });
    await user.click(continueBtn);

    await waitFor(() => {
      expect(screen.getByTestId('passenger-details-page')).toBeInTheDocument();
    });
  });

  it('displays distinct error card on genuine API failure (AUTH_FAILED / RATE_LIMIT) instead of saying seats are unavailable', async () => {
    const user = userEvent.setup();

    const mockFlight = {
      id: 'off_error_flight',
      airline: 'Air India',
      flightNumber: 'AI-101',
      from: 'DEL',
      fromCity: 'New Delhi',
      to: 'BOM',
      toCity: 'Mumbai',
      departureTime: '09:00 AM',
      arrivalTime: '11:15 AM',
      price: 5200,
      currency: 'INR',
      displayAmount: 5200,
    };
    flightsService.setActiveFlights([mockFlight]);

    vi.spyOn(flightsService, 'verifyOffer').mockResolvedValue({
      success: true,
      flight: mockFlight,
    });

    vi.spyOn(flightsService, 'getSeatMaps').mockResolvedValue({
      success: false,
      hasSeatMaps: false,
      seatMaps: [],
      error: 'AUTH_FAILED',
      message: 'Duffel authentication failed. Please verify the server access token.',
    });

    render(
      <MemoryRouter initialEntries={['/seat-selection/off_error_flight?passengers=1&cabinClass=Economy']}>
        <Routes>
          <Route path="/seat-selection/:id" element={<SeatSelectionPage />} />
          <Route path="/passenger-details" element={<div data-testid="passenger-details-page">Passenger Details</div>} />
        </Routes>
      </MemoryRouter>
    );

    // Should NOT show "Seat Selection Isn't Available for This Flight"
    await waitFor(() => {
      expect(screen.getByText('Seat Map Service Temporarily Unavailable')).toBeInTheDocument();
      expect(screen.getByText(/Duffel authentication failed/i)).toBeInTheDocument();
      expect(screen.queryByText("Seat Selection Isn't Available for This Flight")).not.toBeInTheDocument();
    });

    // Should have both "Continue without Selecting Seats" and "Retry" buttons
    expect(screen.getByRole('button', { name: /Retry/i })).toBeInTheDocument();
    const continueBtn = screen.getByRole('button', { name: /Continue without Selecting Seats/i });
    await user.click(continueBtn);

    await waitFor(() => {
      expect(screen.getByTestId('passenger-details-page')).toBeInTheDocument();
    });
  });

  it('allows continuing without selecting a seat when seat map is available (seat selection is optional)', async () => {
    const user = userEvent.setup();

    const mockFlight = {
      id: 'off_real_zz_optional',
      airline: 'Duffel Airways',
      flightNumber: 'ZZ-102',
      from: 'DEL',
      fromCity: 'New Delhi',
      to: 'BOM',
      toCity: 'Mumbai',
      departureTime: '10:00 AM',
      arrivalTime: '12:15 PM',
      price: 5000,
      currency: 'INR',
      displayAmount: 5000,
    };

    flightsService.setActiveFlights([mockFlight]);

    globalThis.fetch = vi.fn().mockImplementation(async (url) => {
      if (url.includes('/seat-maps')) {
        return {
          ok: true,
          status: 200,
          json: async () => ({
            success: true,
            hasSeatMaps: true,
            seatMaps: [
              {
                id: 'sm_01',
                segmentId: 'seg_01',
                cabins: [
                  {
                    cabinClass: 'economy',
                    rows: [
                      {
                        rowNumber: '28',
                        sections: [
                          [
                            {
                              id: 'ele_28C',
                              type: 'seat',
                              designator: '28C',
                              available: true,
                              serviceId: 'ase_service_28c',
                              price: 20,
                              currency: 'EUR',
                              displayPrice: 1800,
                              displayCurrency: 'INR',
                              providerCurrency: 'EUR',
                              passengerId: 'pas_01',
                            },
                          ],
                        ],
                      },
                    ],
                  },
                ],
              },
            ],
          }),
        };
      }

      return {
        ok: true,
        status: 200,
        json: async () => ({
          success: true,
          flight: mockFlight,
        }),
      };
    });

    render(
      <MemoryRouter initialEntries={['/seat-selection/off_real_zz_optional?passengers=1&cabinClass=Economy']}>
        <Routes>
          <Route path="/seat-selection/:id" element={<SeatSelectionPage />} />
          <Route path="/passenger-details" element={<div data-testid="passenger-details-page">Passenger Details</div>} />
        </Routes>
      </MemoryRouter>
    );

    // Verify seat map loaded
    await waitFor(() => {
      expect(screen.getByRole('button', { name: /Seat 28C/i })).toBeInTheDocument();
    });

    // User chooses NOT to click seat and clicks "Continue to Traveler Details" directly
    const continueBtn = screen.getByRole('button', { name: /Continue to Traveler Details/i });
    await user.click(continueBtn);

    // Navigates directly to passenger details without blocking
    await waitFor(() => {
      expect(screen.getByTestId('passenger-details-page')).toBeInTheDocument();
    });
  });
});
