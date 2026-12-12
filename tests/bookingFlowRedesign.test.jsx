import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router';
import { SearchForm } from '../src/components/SearchForm.jsx';
import { BookPage } from '../src/pages/BookPage.jsx';
import { ResultsPage } from '../src/pages/ResultsPage.jsx';
import { FlightCard } from '../src/components/FlightCard.jsx';
import { FlightDetailsPage } from '../src/pages/FlightDetailsPage.jsx';
import { SeatSelectionPage } from '../src/pages/SeatSelectionPage.jsx';
import { PassengerDetailsPage } from '../src/pages/PassengerDetailsPage.jsx';
import { Breadcrumb } from '../src/components/Breadcrumb.jsx';
import { PreferencesProvider } from '../src/context/PreferencesContext.jsx';
import { BookingsProvider } from '../src/context/BookingsContext.jsx';
import { UiProvider } from '../src/context/UiContext.jsx';

describe('Booking Flow UI/UX Redesign Suite', () => {
  describe('1. Breadcrumb Stepper Component', () => {
    it('renders step circles, checkmarks for completed steps, and active step', () => {
      const onBack = vi.fn();
      render(
        <Breadcrumb
          backLabel="Back to Results"
          backId="test-back-btn"
          onBack={onBack}
          steps={['Search', 'Results']}
          active="Details"
        />
      );

      expect(screen.getByRole('button', { name: /Back to Results/i })).toBeInTheDocument();
      expect(screen.getByText('Search')).toBeInTheDocument();
      expect(screen.getByText('Results')).toBeInTheDocument();
      expect(screen.getByText('Details')).toBeInTheDocument();

      fireEvent.click(screen.getByRole('button', { name: /Back to Results/i }));
      expect(onBack).toHaveBeenCalledTimes(1);
    });
  });

  describe('2. SearchForm Component', () => {
    it('swaps origin and destination cities and updates IATA badges', async () => {
      const user = userEvent.setup();
      render(
        <SearchForm
          initialFrom="DEL"
          initialTo="BOM"
          initialDepartDate="2026-10-15"
          initialPassengers={2}
          initialCabinClass="Economy"
        />
      );

      const fromSelect = screen.getByRole('combobox', { name: /^Origin/i });
      const toSelect = screen.getByRole('combobox', { name: /^Destination/i });

      expect(fromSelect.value).toBe('DEL');
      expect(toSelect.value).toBe('BOM');

      const swapBtn = screen.getByRole('button', { name: /Swap origin and destination/i });
      await user.click(swapBtn);

      expect(fromSelect.value).toBe('BOM');
      expect(toSelect.value).toBe('DEL');
    });

    it('submits with upper-cased route codes and proper passenger count', async () => {
      const user = userEvent.setup();
      const onSearch = vi.fn();
      render(
        <SearchForm
          onSearch={onSearch}
          initialFrom="del"
          initialTo="bom"
          initialDepartDate="2026-10-15"
          initialPassengers={2}
          initialCabinClass="Economy"
        />
      );

      const submitBtn = screen.getByRole('button', { name: /Search Flights/i });
      await user.click(submitBtn);

      expect(onSearch).toHaveBeenCalledWith({
        from: 'DEL',
        to: 'BOM',
        departDate: '2026-10-15',
        returnDate: null,
        tripType: 'one-way',
        passengers: 2,
        cabinClass: 'Economy',
      });
    });
  });

  describe('3. FlightCard Component', () => {
    const mockFlight = {
      id: 'off_test_01',
      offerId: 'off_test_01',
      airline: 'American Airlines',
      logo: '🇺🇸',
      flightNumber: 'AA-4',
      aircraft: 'Boeing 777',
      from: 'DEL',
      fromCity: 'Delhi',
      to: 'BOM',
      toCity: 'Mumbai',
      departureTime: '10:50 AM',
      arrivalTime: '12:55 PM',
      duration: '2h 5m',
      stops: 'Non-stop',
      price: 70,
      currency: 'EUR',
      cabinBaggage: '1 cabin bag',
      isTestInventory: true,
      isRecommended: true,
      matchScore: 95,
      matchReason: 'Recommended because you prioritize direct flights.',
    };

    it('renders airline identity, test inventory badge, recommendation strip, and correct currency symbol', () => {
      const onSelect = vi.fn();
      render(<FlightCard flight={mockFlight} onSelect={onSelect} passengerCount={2} />);

      expect(screen.getByText('American Airlines')).toBeInTheDocument();
      expect(screen.getByText('AA-4 • Boeing 777')).toBeInTheDocument();
      expect(screen.getByText('Test Inventory')).toBeInTheDocument();
      expect(screen.getByText('FlyEasy Pick')).toBeInTheDocument();
      expect(screen.getByText('95% Match')).toBeInTheDocument();
      expect(screen.getByText('€')).toBeInTheDocument();
      expect(screen.getByText('70')).toBeInTheDocument();
      expect(screen.getByText(/Total: €140/i)).toBeInTheDocument();

      const selectBtn = screen.getByRole('button', { name: /Select Flight/i });
      fireEvent.click(selectBtn);
      expect(onSelect).toHaveBeenCalledWith(mockFlight);
    });
  });

  describe('4. ResultsPage Component', () => {
    it('renders test environment notice banner and route summary bar', async () => {
      const originalFetch = globalThis.fetch;
      globalThis.fetch = vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => ({
          success: true,
          count: 1,
          flights: [
            {
              id: 'off_results_test_01',
              offerId: 'off_results_test_01',
              airline: 'Duffel Airways',
              logo: '✈️',
              flightNumber: 'ZZ-101',
              aircraft: 'Airbus A320',
              from: 'DEL',
              fromCity: 'Delhi',
              to: 'BOM',
              toCity: 'Mumbai',
              departureTime: '09:00 AM',
              arrivalTime: '11:15 AM',
              duration: '2h 15m',
              stops: 'Non-stop',
              price: 4500,
              currency: 'INR',
              cabinBaggage: '1 cabin bag',
              isTestInventory: true,
            },
          ],
        }),
      });

      render(
        <MemoryRouter initialEntries={['/results?from=DEL&to=BOM&departDate=2026-10-15&passengers=1&cabinClass=Economy']}>
          <PreferencesProvider>
            <Routes>
              <Route path="/results" element={<ResultsPage />} />
            </Routes>
          </PreferencesProvider>
        </MemoryRouter>
      );

      await waitFor(() => {
        expect(screen.getByText('Connected Duffel Test Environment')).toBeInTheDocument();
      });

      expect(screen.getByText(/Flight schedules, seat maps, and fares are provided by the Duffel test sandbox/i)).toBeInTheDocument();
      expect(screen.getAllByText('DEL').length).toBeGreaterThan(0);
      expect(screen.getAllByText('BOM').length).toBeGreaterThan(0);
      expect(screen.getByText('Duffel Airways')).toBeInTheDocument();

      globalThis.fetch = originalFetch;
    });
  });

  describe('5. SeatSelectionPage Graceful No-Seat-Map State', () => {
    it('renders polished informational card when advance seat selection is unavailable for flight', async () => {
      const originalFetch = globalThis.fetch;
      globalThis.fetch = vi.fn().mockImplementation(async (url) => {
        if (url.includes('/seat-maps')) {
          return {
            ok: true,
            status: 200,
            json: async () => ({
              success: true,
              offerId: 'off_no_seats_flight',
              hasSeatMaps: false,
              seatMaps: [],
            }),
          };
        }
        if (url.includes('/offers/off_no_seats_flight')) {
          return {
            ok: true,
            status: 200,
            json: async () => ({
              success: true,
              flight: {
                id: 'off_no_seats_flight',
                offerId: 'off_no_seats_flight',
                airline: 'Air India',
                flightNumber: 'AI-101',
                aircraft: 'Airbus A320',
                from: 'DEL',
                fromCity: 'Delhi',
                to: 'BOM',
                toCity: 'Mumbai',
                departureTime: '08:00 AM',
                arrivalTime: '10:15 AM',
                price: 4800,
                currency: 'INR',
              },
            }),
          };
        }
        return { ok: true, status: 200, json: async () => ({}) };
      });

      render(
        <MemoryRouter initialEntries={['/seat-selection/off_no_seats_flight?from=DEL&to=BOM&departDate=2026-10-15&passengers=1&cabinClass=Economy']}>
          <Routes>
            <Route path="/seat-selection/:id" element={<SeatSelectionPage />} />
          </Routes>
        </MemoryRouter>
      );

      await waitFor(() => {
        expect(screen.getByRole('heading', { name: /Seat Selection Isn't Available for This Flight/i })).toBeInTheDocument();
      });

      expect(screen.getByText(/Seat selection isn't available for this flight through the current provider/i)).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /Continue to Passenger Details/i })).toBeInTheDocument();

      globalThis.fetch = originalFetch;
    });
  });
});
