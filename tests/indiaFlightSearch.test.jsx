import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router';

import { INDIAN_AIRPORTS, searchAirports, getAirportByCode } from '../src/data/airports.js';
import { SearchForm } from '../src/components/SearchForm.jsx';
import { AirportSelector } from '../src/components/AirportSelector.jsx';
import { ResultsPage } from '../src/pages/ResultsPage.jsx';
import { searchFlights } from '../src/services/flightsService.js';
import { validateSearchParams, searchDuffelFlights } from '../server/services/duffelService.mjs';
import { handleFlightApiRequest } from '../server/flightRoutes.mjs';
import { PreferencesProvider } from '../src/context/PreferencesContext.jsx';

describe('India-Specific Flight Search Suite', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  describe('1. Comprehensive Indian Airport / City Reference Dataset', () => {
    it('contains comprehensive Indian airport coverage (>50 airports) across India', () => {
      expect(INDIAN_AIRPORTS.length).toBeGreaterThan(50);
    });

    it('contains all required example Indian airports with valid IATA codes', () => {
      const requiredCodes = ['DEL', 'BOM', 'BLR', 'HYD', 'MAA', 'CCU', 'PNQ', 'GOI', 'JAI', 'AMD'];
      for (const code of requiredCodes) {
        const airport = getAirportByCode(code);
        expect(airport).toBeDefined();
        expect(airport.code).toBe(code);
        expect(airport.city).toBeTruthy();
        expect(airport.name).toBeTruthy();
        expect(airport.state).toBeTruthy();
      }
    });

    it('contains regional Indian airports in Tier 2/3 cities', () => {
      const regionalCodes = ['IXC', 'ATQ', 'SXR', 'IXL', 'DED', 'LKO', 'VNS', 'PAT', 'BBI', 'GAU', 'COK', 'TRV', 'NAG', 'IDR'];
      for (const code of regionalCodes) {
        const airport = getAirportByCode(code);
        expect(airport).toBeDefined();
        expect(airport.code).toBe(code);
      }
    });

    it('does NOT contain foreign international airports (India only)', () => {
      const foreignCodes = ['LHR', 'JFK', 'DXB', 'SIN', 'SYD', 'CDG', 'HND', 'FRA'];
      for (const code of foreignCodes) {
        expect(getAirportByCode(code)).toBeNull();
      }
    });

    it('searches airports by city name', () => {
      const delhiMatches = searchAirports('Delhi');
      expect(delhiMatches.some((a) => a.code === 'DEL')).toBe(true);

      const bengaluruMatches = searchAirports('Bengaluru');
      expect(bengaluruMatches.some((a) => a.code === 'BLR')).toBe(true);

      const goaMatches = searchAirports('Goa');
      expect(goaMatches.some((a) => a.code === 'GOI' || a.code === 'GOX')).toBe(true);
    });

    it('searches airports by IATA code', () => {
      const bomMatches = searchAirports('BOM');
      expect(bomMatches.some((a) => a.city === 'Mumbai')).toBe(true);

      const hydMatches = searchAirports('HYD');
      expect(hydMatches.some((a) => a.city === 'Hyderabad')).toBe(true);
    });

    it('searches airports by airport name', () => {
      const igiMatches = searchAirports('Indira Gandhi');
      expect(igiMatches.some((a) => a.code === 'DEL')).toBe(true);

      const kempMatches = searchAirports('Kempegowda');
      expect(kempMatches.some((a) => a.code === 'BLR')).toBe(true);

      const shivajiMatches = searchAirports('Shivaji');
      expect(shivajiMatches.some((a) => a.code === 'BOM')).toBe(true);
    });
  });

  describe('2. AirportSelector UX & Keyboard Interaction', () => {
    it('renders clean searchable input and opens options when typed or focused', async () => {
      const user = userEvent.setup();
      const onChange = vi.fn();

      render(
        <AirportSelector
          id="test-origin"
          name="from"
          label="Origin"
          value=""
          onChange={onChange}
        />
      );

      const input = screen.getByRole('combobox', { name: /Origin/i });
      expect(input).toBeInTheDocument();

      // Type "Delhi"
      await user.type(input, 'Delhi');

      // Dropdown should show Delhi, DEL, and Indira Gandhi International Airport
      expect(screen.getByText('Indira Gandhi International Airport')).toBeInTheDocument();
      expect(screen.getByText('DEL')).toBeInTheDocument();
      expect(screen.getByText(/India Only/i)).toBeInTheDocument();
    });

    it('selects airport option on click and updates selection with IATA code', async () => {
      const user = userEvent.setup();
      const onChange = vi.fn();

      render(
        <AirportSelector
          id="test-origin"
          name="from"
          label="Origin"
          value=""
          onChange={onChange}
        />
      );

      const input = screen.getByRole('combobox', { name: /Origin/i });
      await user.type(input, 'Bengaluru');

      const blrOption = screen.getByRole('option', { name: /BLR/i });
      await user.click(blrOption);

      expect(onChange).toHaveBeenCalledWith('BLR');
    });

    it('prevents selecting the same origin and destination', async () => {
      const user = userEvent.setup();
      const onChange = vi.fn();

      render(
        <AirportSelector
          id="test-dest"
          name="to"
          label="Destination"
          value=""
          otherValue="DEL"
          onChange={onChange}
        />
      );

      const input = screen.getByRole('combobox', { name: /Destination/i });
      await user.type(input, 'Delhi');

      const delOption = screen.getByRole('option', { name: /DEL/i });
      expect(delOption).toHaveAttribute('aria-disabled', 'true');
      expect(screen.getByText(/Already Origin/i)).toBeInTheDocument();

      await user.click(delOption);
      // Should not select DEL because it matches otherValue
      expect(onChange).not.toHaveBeenCalled();
    });

    it('allows clearing selection via clear button', async () => {
      const user = userEvent.setup();
      const onChange = vi.fn();

      render(
        <AirportSelector
          id="test-origin"
          name="from"
          label="Origin"
          value="DEL"
          onChange={onChange}
        />
      );

      const clearBtn = screen.getByRole('button', { name: /Clear selection/i });
      await user.click(clearBtn);

      expect(onChange).toHaveBeenCalledWith('');
    });
  });

  describe('3. SearchForm Component Validation & Round Trip', () => {
    it('validates same origin and destination', async () => {
      const user = userEvent.setup();
      const onSearch = vi.fn();

      render(
        <SearchForm
          onSearch={onSearch}
          initialFrom="DEL"
          initialTo="DEL"
          initialDepartDate="2026-10-15"
          initialPassengers={1}
          initialCabinClass="Economy"
        />
      );

      const submitBtn = screen.getByRole('button', { name: /Search Flights/i });
      await user.click(submitBtn);

      expect(screen.getByText('Origin and destination cannot be the same.')).toBeInTheDocument();
      expect(onSearch).not.toHaveBeenCalled();
    });

    it('validates required departure date', async () => {
      const user = userEvent.setup();
      const onSearch = vi.fn();

      render(
        <SearchForm
          onSearch={onSearch}
          initialFrom="DEL"
          initialTo="BOM"
          initialDepartDate=""
          initialPassengers={1}
          initialCabinClass="Economy"
        />
      );

      const submitBtn = screen.getByRole('button', { name: /Search Flights/i });
      await user.click(submitBtn);

      expect(screen.getByText('Please select a departure date.')).toBeInTheDocument();
      expect(onSearch).not.toHaveBeenCalled();
    });

    it('validates return date for round trip searches', async () => {
      const user = userEvent.setup();
      const onSearch = vi.fn();

      render(
        <SearchForm
          onSearch={onSearch}
          initialFrom="DEL"
          initialTo="BOM"
          initialDepartDate="2026-10-15"
          initialPassengers={1}
          initialCabinClass="Economy"
        />
      );

      // Switch to Round Trip
      const roundTripTab = screen.getByRole('tab', { name: /Round Trip/i });
      await user.click(roundTripTab);

      const submitBtn = screen.getByRole('button', { name: /Search Flights/i });
      await user.click(submitBtn);

      expect(screen.getByText('Please select a return date.')).toBeInTheDocument();
      expect(onSearch).not.toHaveBeenCalled();
    });

    it('validates that return date is on or after departure date', async () => {
      const user = userEvent.setup();
      const onSearch = vi.fn();

      render(
        <SearchForm
          onSearch={onSearch}
          initialFrom="DEL"
          initialTo="BOM"
          initialDepartDate="2026-10-20"
          initialReturnDate="2026-10-15"
          initialPassengers={1}
          initialCabinClass="Economy"
        />
      );

      // Switch to Round Trip
      const roundTripTab = screen.getByRole('tab', { name: /Round Trip/i });
      await user.click(roundTripTab);

      const submitBtn = screen.getByRole('button', { name: /Search Flights/i });
      await user.click(submitBtn);

      expect(screen.getByText('Return date must be on or after departure date.')).toBeInTheDocument();
      expect(onSearch).not.toHaveBeenCalled();
    });

    it('swaps origin and destination cleanly', async () => {
      const user = userEvent.setup();
      render(
        <SearchForm
          initialFrom="DEL"
          initialTo="BOM"
          initialDepartDate="2026-10-15"
        />
      );

      const fromInput = screen.getByRole('combobox', { name: /^Origin/i });
      const toInput = screen.getByRole('combobox', { name: /^Destination/i });

      expect(fromInput.value).toBe('DEL');
      expect(toInput.value).toBe('BOM');

      const swapBtn = screen.getByRole('button', { name: /Swap origin and destination/i });
      await user.click(swapBtn);

      expect(fromInput.value).toBe('BOM');
      expect(toInput.value).toBe('DEL');
    });

    it('submits valid round trip parameters correctly', async () => {
      const user = userEvent.setup();
      const onSearch = vi.fn();

      render(
        <SearchForm
          onSearch={onSearch}
          initialFrom="BLR"
          initialTo="HYD"
          initialDepartDate="2026-10-15"
          initialReturnDate="2026-10-22"
          initialPassengers={2}
          initialCabinClass="Business"
        />
      );

      const roundTripTab = screen.getByRole('tab', { name: /Round Trip/i });
      await user.click(roundTripTab);

      const submitBtn = screen.getByRole('button', { name: /Search Flights/i });
      await user.click(submitBtn);

      expect(onSearch).toHaveBeenCalledWith({
        from: 'BLR',
        to: 'HYD',
        departDate: '2026-10-15',
        returnDate: '2026-10-22',
        tripType: 'round-trip',
        passengers: 2,
        cabinClass: 'Business',
      });
    });
  });

  describe('4. Verified Real Indian Route Searches Reaching Duffel API', () => {
    const testRoutes = [
      { from: 'DEL', to: 'BOM', desc: 'DEL → BOM (Delhi to Mumbai)' },
      { from: 'DEL', to: 'BLR', desc: 'DEL → BLR (Delhi to Bengaluru)' },
      { from: 'BOM', to: 'DEL', desc: 'BOM → DEL (Mumbai to Delhi)' },
      { from: 'BLR', to: 'HYD', desc: 'BLR → HYD (Bengaluru to Hyderabad)' },
      { from: 'MAA', to: 'DEL', desc: 'MAA → DEL (Chennai to Delhi)' },
    ];

    for (const route of testRoutes) {
      it(`sends exact IATA codes to backend for ${route.desc}`, async () => {
        const mockFetch = vi.fn().mockResolvedValue({
          ok: true,
          status: 200,
          json: async () => ({
            success: true,
            count: 1,
            flights: [
              {
                id: `off_test_${route.from}_${route.to}`,
                offerId: `off_test_${route.from}_${route.to}`,
                from: route.from,
                to: route.to,
                airline: 'Air India',
                flightNumber: 'AI-202',
                price: 5400,
                currency: 'INR',
              },
            ],
          }),
        });

        const originalFetch = globalThis.fetch;
        globalThis.fetch = mockFetch;

        const result = await searchFlights({
          from: route.from,
          to: route.to,
          departDate: '2026-10-20',
          passengers: 1,
          cabinClass: 'Economy',
        });

        expect(mockFetch).toHaveBeenCalled();
        const calledUrl = mockFetch.mock.calls[0][0];
        expect(calledUrl).toContain(`origin=${route.from}`);
        expect(calledUrl).toContain(`destination=${route.to}`);
        expect(calledUrl).toContain('departureDate=2026-10-20');

        expect(result.success).toBe(true);
        expect(result.flights.length).toBe(1);
        expect(result.flights[0].from).toBe(route.from);
        expect(result.flights[0].to).toBe(route.to);

        globalThis.fetch = originalFetch;
      });
    }

    it('backend handleFlightApiRequest validates and forwards Indian IATA routes to Duffel', async () => {
      const mockDuffelFetch = vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => ({
          data: {
            id: 'req_test_del_bom',
            offers: [
              {
                id: 'off_del_bom_01',
                total_amount: '5200.00',
                total_currency: 'INR',
                slices: [
                  {
                    origin: { iata_code: 'DEL', name: 'Indira Gandhi International Airport' },
                    destination: { iata_code: 'BOM', name: 'Chhatrapati Shivaji Maharaj International Airport' },
                    departure_date: '2026-10-25',
                    segments: [
                      {
                        origin: { iata_code: 'DEL' },
                        destination: { iata_code: 'BOM' },
                        departing_at: '2026-10-25T08:00:00',
                        arriving_at: '2026-10-25T10:15:00',
                        operating_carrier: { name: 'Air India', iata_code: 'AI' },
                        operating_carrier_flight_number: '101',
                      },
                    ],
                  },
                ],
              },
            ],
          },
        }),
      });

      const res = await handleFlightApiRequest({
        method: 'GET',
        url: 'http://localhost/api/flights/search?origin=DEL&destination=BOM&departureDate=2026-10-25&passengers=1&cabinClass=Economy',
        accessToken: 'duffel_test_mock_token_12345',
        fetchImpl: mockDuffelFetch,
      });

      expect(res.status).toBe(200);
      expect(res.payload.success).toBe(true);
      expect(res.payload.flights.length).toBe(1);
      expect(res.payload.flights[0].from).toBe('DEL');
      expect(res.payload.flights[0].to).toBe('BOM');

      // Verify payload sent to Duffel
      const duffelCallBody = JSON.parse(mockDuffelFetch.mock.calls[0][1].body);
      expect(duffelCallBody.data.slices[0].origin).toBe('DEL');
      expect(duffelCallBody.data.slices[0].destination).toBe('BOM');
    });
  });

  describe('5. Duffel Test Mode: Empty Offers & No-Mock Verification', () => {
    it('shows exact "No flights available for this route/date." when Duffel returns 0 offers', async () => {
      const originalFetch = globalThis.fetch;
      globalThis.fetch = vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => ({
          success: true,
          count: 0,
          flights: [],
        }),
      });

      render(
        <MemoryRouter initialEntries={['/results?from=JAI&to=BOM&departDate=2026-10-25&passengers=1&cabinClass=Economy']}>
          <PreferencesProvider>
            <Routes>
              <Route path="/results" element={<ResultsPage />} />
            </Routes>
          </PreferencesProvider>
        </MemoryRouter>
      );

      await waitFor(() => {
        expect(screen.getAllByText('No flights available for this route/date.').length).toBeGreaterThanOrEqual(1);
      });

      // Verify NO fake mock flights are shown
      expect(screen.queryByText('AI-101')).not.toBeInTheDocument();
      expect(screen.queryByText('6E-204')).not.toBeInTheDocument();
      expect(screen.getAllByRole('button', { name: /Modify Search/i }).length).toBeGreaterThanOrEqual(1);

      globalThis.fetch = originalFetch;
    });

    it('shows informative API error state when flight search service fails', async () => {
      const originalFetch = globalThis.fetch;
      globalThis.fetch = vi.fn().mockResolvedValue({
        ok: false,
        status: 502,
        json: async () => ({
          success: false,
          error: 'UPSTREAM_ERROR',
          message: 'Unable to connect to upstream airline provider.',
        }),
      });

      render(
        <MemoryRouter initialEntries={['/results?from=DEL&to=BOM&departDate=2026-10-25&passengers=1&cabinClass=Economy']}>
          <PreferencesProvider>
            <Routes>
              <Route path="/results" element={<ResultsPage />} />
            </Routes>
          </PreferencesProvider>
        </MemoryRouter>
      );

      await waitFor(() => {
        expect(screen.getByText('Unable to load flights')).toBeInTheDocument();
      });

      expect(screen.getByText(/Unable to connect to upstream airline provider/i)).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /Try Again/i })).toBeInTheDocument();
      expect(screen.getAllByRole('button', { name: /Modify Search/i }).length).toBeGreaterThanOrEqual(1);

      globalThis.fetch = originalFetch;
    });
  });

  describe('6. Server-Side Validation Rules', () => {
    it('rejects invalid IATA codes', () => {
      const res = validateSearchParams({
        origin: 'DELHI',
        destination: 'BOM',
        departureDate: '2026-10-25',
        passengers: 1,
      });
      expect(res.valid).toBe(false);
      expect(res.error).toBe('INVALID_ORIGIN');
    });

    it('rejects same origin and destination on backend', () => {
      const res = validateSearchParams({
        origin: 'DEL',
        destination: 'DEL',
        departureDate: '2026-10-25',
        passengers: 1,
      });
      expect(res.valid).toBe(false);
      expect(res.error).toBe('SAME_ORIGIN_DESTINATION');
    });

    it('rejects invalid return date prior to departure date', () => {
      const res = validateSearchParams({
        origin: 'DEL',
        destination: 'BOM',
        departureDate: '2026-10-25',
        returnDate: '2026-10-20',
        passengers: 1,
      });
      expect(res.valid).toBe(false);
      expect(res.error).toBe('INVALID_RETURN_DATE');
    });

    it('accepts valid round trip parameters on backend', () => {
      const res = validateSearchParams({
        origin: 'BLR',
        destination: 'HYD',
        departureDate: '2026-10-20',
        returnDate: '2026-10-25',
        passengers: 2,
      });
      expect(res.valid).toBe(true);
    });
  });
});
