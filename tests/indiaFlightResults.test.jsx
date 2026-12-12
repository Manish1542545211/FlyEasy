import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import {
  isIndianDomesticAirline,
  filterIndianDomesticFlights,
  deduplicateFlightOffers,
  normalizeDuffelOffers,
} from '../server/normalizeDuffel.mjs';
import {
  isIndianDomesticAirline as isIndianFrontend,
  filterIndianDomesticFlights as filterIndianFrontend,
} from '../src/utils/indianAirlines.js';
import { ResultsPage } from '../src/pages/ResultsPage.jsx';
import { FlightCard } from '../src/components/FlightCard.jsx';
import { PreferencesProvider } from '../src/context/PreferencesContext.jsx';

describe('Phase: India-Specific Flight Results Suite', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  describe('1. India-Only Airlines Filtering', () => {
    it('accepts valid Indian domestic carriers by carrier code and airline name', () => {
      const validCarriers = [
        { airline: 'Air India', flightNumber: 'AI-101', carrierCode: 'AI' },
        { airline: 'IndiGo', flightNumber: '6E-204', carrierCode: '6E' },
        { airline: 'Air India Express', flightNumber: 'IX-355', carrierCode: 'IX' },
        { airline: 'Akasa Air', flightNumber: 'QP-1102', carrierCode: 'QP' },
        { airline: 'SpiceJet', flightNumber: 'SG-291', carrierCode: 'SG' },
        { airline: 'Vistara', flightNumber: 'UK-815', carrierCode: 'UK' },
        { airline: 'Alliance Air', flightNumber: '9I-645', carrierCode: '9I' },
        { airline: 'Star Air', flightNumber: 'S5-112', carrierCode: 'S5' },
        { airline: 'Fly91', flightNumber: 'IC-201', carrierCode: 'IC' },
      ];

      for (const flight of validCarriers) {
        expect(isIndianDomesticAirline(flight)).toBe(true);
        expect(isIndianFrontend(flight)).toBe(true);
      }
    });

    it('strictly rejects foreign carriers and synthetic test airlines', () => {
      const foreignCarriers = [
        { airline: 'American Airlines', flightNumber: 'AA-118', carrierCode: 'AA' },
        { airline: 'British Airways', flightNumber: 'BA-0117', carrierCode: 'BA' },
        { airline: 'Duffel Airways', flightNumber: 'ZZ-8388', carrierCode: 'ZZ' },
        { airline: 'Lufthansa', flightNumber: 'LH-760', carrierCode: 'LH' },
        { airline: 'Emirates', flightNumber: 'EK-512', carrierCode: 'EK' },
        { airline: 'United Airlines', flightNumber: 'UA-82', carrierCode: 'UA' },
      ];

      for (const flight of foreignCarriers) {
        expect(isIndianDomesticAirline(flight)).toBe(false);
        expect(isIndianFrontend(flight)).toBe(false);
      }
    });

    it('filterIndianDomesticFlights drops foreign airlines without renaming them', () => {
      const mixedFlights = [
        { id: '1', airline: 'Air India', flightNumber: 'AI-101' },
        { id: '2', airline: 'British Airways', flightNumber: 'BA-117' },
        { id: '3', airline: 'American Airlines', flightNumber: 'AA-118' },
        { id: '4', airline: 'IndiGo', flightNumber: '6E-501' },
        { id: '5', airline: 'Duffel Airways', flightNumber: 'ZZ-999' },
      ];

      const filtered = filterIndianDomesticFlights(mixedFlights);
      expect(filtered.length).toBe(2);
      expect(filtered.map((f) => f.airline)).toEqual(['Air India', 'IndiGo']);

      // Confirm foreign airlines were NOT renamed to Indian airlines
      expect(filtered.some((f) => f.airline.includes('British'))).toBe(false);
      expect(filtered.some((f) => f.airline.includes('American'))).toBe(false);
      expect(filtered.some((f) => f.airline.includes('Duffel'))).toBe(false);
    });
  });

  describe('2. Deduplication of Identical Offers', () => {
    it('deduplicates effectively identical offers and keeps the lowest price offer', () => {
      const duplicateOffers = [
        {
          id: 'off_ai_high',
          from: 'DEL',
          to: 'BOM',
          airline: 'Air India',
          flightNumber: 'AI-2425',
          departureTime: '10:30 AM',
          arrivalTime: '12:50 PM',
          stops: 'Non-stop',
          price: 101,
          currency: 'EUR',
        },
        {
          id: 'off_ai_best',
          from: 'DEL',
          to: 'BOM',
          airline: 'Air India',
          flightNumber: 'AI-2425',
          departureTime: '10:30 AM',
          arrivalTime: '12:50 PM',
          stops: 'Non-stop',
          price: 85,
          currency: 'EUR',
        },
        {
          id: 'off_ai_mid',
          from: 'DEL',
          to: 'BOM',
          airline: 'Air India',
          flightNumber: 'AI-2425',
          departureTime: '10:30 AM',
          arrivalTime: '12:50 PM',
          stops: 'Non-stop',
          price: 91,
          currency: 'EUR',
        },
      ];

      const deduped = deduplicateFlightOffers(duplicateOffers);
      expect(deduped.length).toBe(1);
      expect(deduped[0].id).toBe('off_ai_best');
      expect(deduped[0].price).toBe(85);
      expect(deduped[0].flightNumber).toBe('AI-2425');
    });

    it('preserves distinct flight schedules and flight numbers around similar times', () => {
      const multipleSchedules = [
        {
          id: 'off_flight_1',
          from: 'DEL',
          to: 'BOM',
          airline: 'Air India',
          flightNumber: 'AI-2425',
          departureTime: '10:30 PM',
          arrivalTime: '12:45 AM',
          stops: 'Non-stop',
          price: 85,
        },
        {
          id: 'off_flight_2',
          from: 'DEL',
          to: 'BOM',
          airline: 'Air India',
          flightNumber: 'AI-2951',
          departureTime: '11:15 PM',
          arrivalTime: '01:30 AM',
          stops: 'Non-stop',
          price: 90,
        },
      ];

      const deduped = deduplicateFlightOffers(multipleSchedules);
      expect(deduped.length).toBe(2);
      expect(deduped.map((f) => f.flightNumber)).toEqual(['AI-2425', 'AI-2951']);
    });
  });

  describe('3. Integration via normalizeDuffelOffers', () => {
    it('normalizes raw Duffel offers with Indian filtering and deduplication enabled', () => {
      const mockRawOffers = [
        // Foreign airline (should be removed)
        {
          id: 'off_ba_01',
          total_amount: '68.00',
          total_currency: 'EUR',
          owner: { name: 'British Airways', iata_code: 'BA' },
          slices: [
            {
              duration: 'PT2H5M',
              segments: [
                {
                  origin: { iata_code: 'DEL', city_name: 'Delhi' },
                  destination: { iata_code: 'BOM', city_name: 'Mumbai' },
                  departing_at: '2026-10-15T10:50:00',
                  arriving_at: '2026-10-15T12:55:00',
                  operating_carrier: { name: 'British Airways', iata_code: 'BA' },
                  operating_carrier_flight_number: '117',
                },
              ],
            },
          ],
        },
        // Indian carrier offer A (higher price)
        {
          id: 'off_ai_higher',
          total_amount: '101.00',
          total_currency: 'EUR',
          owner: { name: 'Air India', iata_code: 'AI' },
          slices: [
            {
              duration: 'PT2H20M',
              segments: [
                {
                  origin: { iata_code: 'DEL', city_name: 'Delhi' },
                  destination: { iata_code: 'BOM', city_name: 'Mumbai' },
                  departing_at: '2026-10-15T10:30:00',
                  arriving_at: '2026-10-15T12:50:00',
                  operating_carrier: { name: 'Air India', iata_code: 'AI' },
                  operating_carrier_flight_number: '2425',
                },
              ],
            },
          ],
        },
        // Indian carrier offer B (lower price, same flight)
        {
          id: 'off_ai_cheaper',
          total_amount: '85.00',
          total_currency: 'EUR',
          owner: { name: 'Air India', iata_code: 'AI' },
          slices: [
            {
              duration: 'PT2H20M',
              segments: [
                {
                  origin: { iata_code: 'DEL', city_name: 'Delhi' },
                  destination: { iata_code: 'BOM', city_name: 'Mumbai' },
                  departing_at: '2026-10-15T10:30:00',
                  arriving_at: '2026-10-15T12:50:00',
                  operating_carrier: { name: 'Air India', iata_code: 'AI' },
                  operating_carrier_flight_number: '2425',
                },
              ],
            },
          ],
        },
      ];

      const results = normalizeDuffelOffers(mockRawOffers, 'Economy');
      expect(results.length).toBe(1);
      expect(results[0].id).toBe('off_ai_cheaper');
      expect(results[0].airline).toBe('Air India');
      expect(results[0].price).toBe(85);
    });

    it('returns empty array when no Indian domestic offers exist without fabricating fake flights', () => {
      const foreignOnlyOffers = [
        {
          id: 'off_foreign_1',
          total_amount: '75.00',
          total_currency: 'EUR',
          owner: { name: 'American Airlines', iata_code: 'AA' },
          slices: [
            {
              segments: [
                {
                  origin: { iata_code: 'DEL' },
                  destination: { iata_code: 'BOM' },
                  departing_at: '2026-10-15T10:00:00',
                  arriving_at: '2026-10-15T12:00:00',
                  operating_carrier: { name: 'American Airlines', iata_code: 'AA' },
                  operating_carrier_flight_number: '118',
                },
              ],
            },
          ],
        },
      ];

      const results = normalizeDuffelOffers(foreignOnlyOffers, 'Economy');
      expect(results.length).toBe(0);
    });
  });

  describe('4. Results UI & Wording', () => {
    it('does NOT display "Live Duffel Fare" in FlightCard for test mode flights', () => {
      const testFlight = {
        id: 'off_sample',
        airline: 'Air India',
        flightNumber: 'AI-101',
        from: 'DEL',
        fromCity: 'Delhi',
        to: 'BOM',
        toCity: 'Mumbai',
        departureTime: '10:00 AM',
        arrivalTime: '12:15 PM',
        duration: '2h 15m',
        stops: 'Non-stop',
        price: 5200,
        currency: 'INR',
        isTestInventory: true,
      };

      render(<FlightCard flight={testFlight} />);

      expect(screen.queryByText(/Live Duffel Fare/i)).not.toBeInTheDocument();
      expect(screen.getByText('Duffel Test Environment')).toBeInTheDocument();
      expect(screen.getByText('Test Inventory')).toBeInTheDocument();
    });

    it('renders "No Indian domestic flights available" proper empty state when 0 results exist', async () => {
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
        <MemoryRouter initialEntries={['/results?from=DEL&to=BOM&departDate=2026-10-15&passengers=1&cabinClass=Economy']}>
          <PreferencesProvider>
            <Routes>
              <Route path="/results" element={<ResultsPage />} />
            </Routes>
          </PreferencesProvider>
        </MemoryRouter>
      );

      await waitFor(() => {
        expect(screen.getByText('No Indian domestic flights available')).toBeInTheDocument();
      });

      expect(screen.getAllByText('No flights available for this route/date.').length).toBeGreaterThan(0);
      expect(screen.getByText(/No scheduled flights from verified Indian domestic carriers/i)).toBeInTheDocument();

      globalThis.fetch = originalFetch;
    });
  });

  describe('5. Interactive Fare Selection Experience', () => {
    it('opens comparison layout showing genuine fare options and benefits', async () => {
      const flightWithFares = {
        id: 'off_indigo_base',
        airline: 'IndiGo',
        flightNumber: '6E-204',
        from: 'DEL',
        fromCity: 'Delhi',
        to: 'BOM',
        toCity: 'Mumbai',
        departureTime: '08:00 AM',
        arrivalTime: '10:15 AM',
        duration: '2h 15m',
        stops: 'Non-stop',
        price: 4500,
        currency: 'INR',
        fareOptions: [
          {
            id: 'off_saver',
            offerId: 'off_saver',
            tierName: 'Saver',
            price: 4500,
            displayAmount: 4500,
            providerAmount: '4500.00',
            providerCurrency: 'INR',
            cabinBaggage: '1 cabin bag (7 kg)',
            checkInBaggage: '1 checked bag (15 kg)',
            conditions: { changeBeforeDeparture: true, refundBeforeDeparture: false },
          },
          {
            id: 'off_flexi',
            offerId: 'off_flexi',
            tierName: 'Flexi Plus',
            price: 5600,
            displayAmount: 5600,
            providerAmount: '5600.00',
            providerCurrency: 'INR',
            cabinBaggage: '1 cabin bag (7 kg)',
            checkInBaggage: '1 checked bag (15 kg)',
            seatSelection: 'Complimentary standard seat',
            conditions: { changeBeforeDeparture: true, refundBeforeDeparture: true },
          },
        ],
      };

      const handleSelect = vi.fn();
      render(<FlightCard flight={flightWithFares} onSelect={handleSelect} />);

      // Opens fare comparison
      const viewFaresBtn = screen.getByRole('button', { name: /View Fares/i });
      fireEvent.click(viewFaresBtn);

      expect(screen.getByText('Available Fare Options')).toBeInTheDocument();
      expect(screen.getByText('Saver')).toBeInTheDocument();
      expect(screen.getByText('Flexi Plus')).toBeInTheDocument();
      expect(screen.getAllByText(/1 cabin bag \(7 kg\)/i).length).toBeGreaterThan(0);
      expect(screen.getByText('Complimentary standard seat')).toBeInTheDocument();
    });

    it('selecting a fare option updates total price in INR and passes correct real offer to onSelect', () => {
      const flightWithFares = {
        id: 'off_1',
        airline: 'Air India',
        flightNumber: 'AI-101',
        from: 'DEL',
        to: 'BOM',
        departureTime: '10:00 AM',
        arrivalTime: '12:15 PM',
        duration: '2h 15m',
        stops: 'Non-stop',
        price: 5000,
        currency: 'INR',
        fareOptions: [
          {
            id: 'off_1_basic',
            offerId: 'off_1_basic',
            tierName: 'Basic',
            price: 5000,
            displayAmount: 5000,
            providerAmount: 55,
            providerCurrency: 'EUR',
          },
          {
            id: 'off_1_flex',
            offerId: 'off_1_flex',
            tierName: 'Flex',
            price: 7200,
            displayAmount: 7200,
            providerAmount: 80,
            providerCurrency: 'EUR',
          },
        ],
      };

      const handleSelect = vi.fn();
      render(<FlightCard flight={flightWithFares} onSelect={handleSelect} />);

      // Open comparison
      fireEvent.click(screen.getByRole('button', { name: /View Fares/i }));

      // Click on Flex fare card / button
      const flexSelectBtn = screen.getByRole('button', { name: /Select Flex/i });
      fireEvent.click(flexSelectBtn);

      expect(handleSelect).toHaveBeenCalledTimes(1);
      const selectedFlight = handleSelect.mock.calls[0][0];
      expect(selectedFlight.id).toBe('off_1_flex');
      expect(selectedFlight.price).toBe(7200);
      expect(selectedFlight.providerAmount).toBe(80);
      expect(selectedFlight.providerCurrency).toBe('EUR');
    });

    it('renders single genuine offer with "Not provided by airline" for missing benefits without inventing fake data', () => {
      const singleOfferFlight = {
        id: 'off_single',
        airline: 'SpiceJet',
        flightNumber: 'SG-291',
        from: 'DEL',
        to: 'BOM',
        departureTime: '06:00 AM',
        arrivalTime: '08:15 AM',
        duration: '2h 15m',
        stops: 'Non-stop',
        price: 4200,
        currency: 'INR',
        fareOptions: [
          {
            id: 'off_single',
            offerId: 'off_single',
            tierName: 'Standard Fare',
            price: 4200,
            displayAmount: 4200,
            cabinBaggage: null,
            checkInBaggage: null,
            conditions: {},
          },
        ],
      };

      render(<FlightCard flight={singleOfferFlight} />);
      fireEvent.click(screen.getByRole('button', { name: /View Fares/i }));

      expect(screen.getByText('Standard Fare')).toBeInTheDocument();
      expect(screen.getAllByText('Not provided by airline').length).toBeGreaterThan(0);
    });
  });
});
