import { describe, it, expect, vi } from 'vitest';
import {
  searchDuffelFlights,
  getDuffelOffer,
  getDuffelSeatMaps,
  createDuffelOrder,
  formatE164Phone,
  splitPassengerName,
  validateSearchParams,
  normalizeCabinClass,
} from '../server/services/duffelService.mjs';
import {
  normalizeDuffelOffer,
  normalizeDuffelOffers,
  normalizeDuffelSeatMap,
  normalizeDuffelSeatMaps,
  sanitizeDuffelOrder,
  formatDuration,
  formatTime,
  extractLayover,
} from '../server/normalizeDuffel.mjs';
import { handleFlightApiRequest } from '../server/flightRoutes.mjs';
import { verifyOffer, getSeatMaps, createFlightOrder, getFlightById } from '../src/services/flightsService.js';

describe('Duffel Service - Unit Tests', () => {
  it('validates search parameters correctly', () => {
    expect(validateSearchParams({ origin: 'DEL', destination: 'BOM', departureDate: '2026-10-15', passengers: 1 }).valid).toBe(true);
    expect(validateSearchParams({ origin: 'DE', destination: 'BOM', departureDate: '2026-10-15', passengers: 1 }).valid).toBe(false);
    expect(validateSearchParams({ origin: 'DEL', destination: 'DEL', departureDate: '2026-10-15', passengers: 1 }).valid).toBe(false);
    expect(validateSearchParams({ origin: 'DEL', destination: 'BOM', departureDate: 'invalid-date', passengers: 1 }).valid).toBe(false);
    expect(validateSearchParams({ origin: 'DEL', destination: 'BOM', departureDate: '2026-10-15', passengers: 0 }).valid).toBe(false);
  });

  it('normalizes cabin classes properly', () => {
    expect(normalizeCabinClass('Economy')).toBe('economy');
    expect(normalizeCabinClass('Business')).toBe('business');
    expect(normalizeCabinClass('First')).toBe('first');
    expect(normalizeCabinClass('unknown')).toBe('economy');
  });

  it('blocks requests when access token is missing', async () => {
    const result = await searchDuffelFlights(
      { origin: 'DEL', destination: 'BOM', departureDate: '2026-10-15', passengers: 1 },
      { accessToken: '' }
    );
    expect(result.success).toBe(false);
    expect(result.error).toBe('NO_ACCESS_TOKEN');
  });

  it('sends correct headers and body to Duffel and parses offers', async () => {
    const mockOffer = {
      id: 'off_test_123',
      total_amount: '4850.00',
      total_currency: 'INR',
      owner: { name: 'Air India', iata_code: 'AI' },
      slices: [
        {
          duration: 'PT2H15M',
          segments: [
            {
              origin: { iata_code: 'DEL', city_name: 'Delhi' },
              destination: { iata_code: 'BOM', city_name: 'Mumbai' },
              departing_at: '2026-10-15T08:00:00',
              arriving_at: '2026-10-15T10:15:00',
              operating_carrier: { name: 'Air India', iata_code: 'AI' },
              operating_carrier_flight_number: '101',
              aircraft: { name: 'Airbus A320neo' },
            },
          ],
        },
      ],
    };

    let capturedUrl = '';
    let capturedHeaders = {};
    let capturedBody = {};

    const mockFetch = vi.fn().mockImplementation(async (url, init) => {
      capturedUrl = url;
      capturedHeaders = init.headers;
      capturedBody = JSON.parse(init.body);
      return {
        ok: true,
        status: 200,
        json: async () => ({ data: { id: 'ofr_req_999', offers: [mockOffer] } }),
      };
    });

    const result = await searchDuffelFlights(
      { origin: 'DEL', destination: 'BOM', departureDate: '2026-10-15', passengers: 2, cabinClass: 'Economy' },
      { accessToken: 'duffel_test_token_xyz', fetchImpl: mockFetch }
    );

    expect(result.success).toBe(true);
    expect(capturedUrl).toContain('https://api.duffel.com/air/offer_requests?return_offers=true');
    expect(capturedHeaders.Authorization).toBe('Bearer duffel_test_token_xyz');
    expect(capturedHeaders['Duffel-Version']).toBe('v2');
    expect(capturedBody.data.slices[0].origin).toBe('DEL');
    expect(capturedBody.data.slices[0].destination).toBe('BOM');
    expect(capturedBody.data.slices[0].departure_date).toBe('2026-10-15');
    expect(capturedBody.data.passengers).toHaveLength(2);
    expect(result.offers).toHaveLength(1);
  });

  it('handles Duffel 401 authentication errors safely without leaking token', async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 401,
      json: async () => ({ errors: [{ message: 'Unauthorized' }] }),
    });

    const result = await searchDuffelFlights(
      { origin: 'DEL', destination: 'BOM', departureDate: '2026-10-15', passengers: 1 },
      { accessToken: 'secret_token_12345', fetchImpl: mockFetch }
    );

    expect(result.success).toBe(false);
    expect(result.error).toBe('AUTH_FAILED');
    expect(JSON.stringify(result)).not.toContain('secret_token_12345');
  });
});

describe('Phase 4.1: Duffel Offer Verification Service - Unit Tests', () => {
  it('rejects getDuffelOffer when offerId is missing or empty', async () => {
    const result = await getDuffelOffer('', { accessToken: 'valid_token' });
    expect(result.success).toBe(false);
    expect(result.error).toBe('INVALID_OFFER_ID');
  });

  it('rejects getDuffelOffer when accessToken is missing', async () => {
    const result = await getDuffelOffer('off_12345', { accessToken: '' });
    expect(result.success).toBe(false);
    expect(result.error).toBe('NO_ACCESS_TOKEN');
  });

  it('retrieves and returns real offer data from Duffel GET /air/offers/:id', async () => {
    const mockOffer = {
      id: 'off_0000AkVerified',
      total_amount: '5150.00',
      total_currency: 'INR',
      expires_at: '2026-10-15T12:00:00Z',
      owner: { name: 'IndiGo', iata_code: '6E' },
      slices: [
        {
          duration: 'PT2H15M',
          segments: [
            {
              origin: { iata_code: 'DEL', city_name: 'Delhi' },
              destination: { iata_code: 'BOM', city_name: 'Mumbai' },
              departing_at: '2026-10-15T08:00:00',
              arriving_at: '2026-10-15T10:15:00',
              operating_carrier: { name: 'IndiGo', iata_code: '6E' },
              operating_carrier_flight_number: '204',
              aircraft: { name: 'Airbus A321neo' },
            },
          ],
        },
      ],
    };

    let capturedUrl = '';
    let capturedHeaders = {};

    const mockFetch = vi.fn().mockImplementation(async (url, init) => {
      capturedUrl = url;
      capturedHeaders = init.headers;
      return {
        ok: true,
        status: 200,
        json: async () => ({ data: mockOffer }),
      };
    });

    const result = await getDuffelOffer('off_0000AkVerified', {
      accessToken: 'duffel_test_key_abc',
      fetchImpl: mockFetch,
    });

    expect(result.success).toBe(true);
    expect(capturedUrl).toBe('https://api.duffel.com/air/offers/off_0000AkVerified');
    expect(capturedHeaders.Authorization).toBe('Bearer duffel_test_key_abc');
    expect(capturedHeaders['Duffel-Version']).toBe('v2');
    expect(result.offer.id).toBe('off_0000AkVerified');
    expect(result.offer.total_amount).toBe('5150.00');
  });

  it('handles expired/unavailable offers (404/410) with clear message', async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 404,
      json: async () => ({ errors: [{ message: 'Offer expired or not found' }] }),
    });

    const result = await getDuffelOffer('off_expired_999', {
      accessToken: 'valid_token_xyz',
      fetchImpl: mockFetch,
    });

    expect(result.success).toBe(false);
    expect(result.error).toBe('OFFER_EXPIRED');
    expect(result.message).toContain('expired or is no longer available');
  });
});

describe('Phase 4.1: Backend Flight Routes (/api/flights/offers/:id) - Unit Tests', () => {
  it('handles GET /api/flights/offers/:id and returns normalized verified flight', async () => {
    const mockOffer = {
      id: 'off_verified_test',
      total_amount: '4650.00',
      total_currency: 'INR',
      expires_at: '2026-10-15T12:00:00Z',
      owner: { name: 'IndiGo', iata_code: '6E' },
      slices: [
        {
          duration: 'PT2H15M',
          segments: [
            {
              origin: { iata_code: 'DEL', city_name: 'Delhi' },
              destination: { iata_code: 'BOM', city_name: 'Mumbai' },
              departing_at: '2026-10-15T11:30:00',
              arriving_at: '2026-10-15T13:45:00',
              operating_carrier: { name: 'IndiGo', iata_code: '6E' },
              operating_carrier_flight_number: '204',
              aircraft: { name: 'Airbus A321neo' },
            },
          ],
        },
      ],
    };

    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ data: mockOffer }),
    });

    const res = await handleFlightApiRequest({
      method: 'GET',
      url: '/api/flights/offers/off_verified_test?cabinClass=Economy',
      accessToken: 'token_12345',
      fetchImpl: mockFetch,
    });

    expect(res.status).toBe(200);
    expect(res.payload.success).toBe(true);
    expect(res.payload.verified).toBe(true);
    expect(res.payload.offerId).toBe('off_verified_test');
    expect(res.payload.flight).toMatchObject({
      id: 'off_verified_test',
      airline: 'IndiGo',
      flightNumber: '6E-204',
      from: 'DEL',
      to: 'BOM',
      price: 4650,
      currency: 'INR',
    });
  });

  it('returns 503 from /api/flights/offers/:id if server token is unconfigured', async () => {
    const res = await handleFlightApiRequest({
      method: 'GET',
      url: '/api/flights/offers/off_test_123',
      accessToken: '',
    });

    expect(res.status).toBe(503);
    expect(res.payload.error).toBe('NO_ACCESS_TOKEN');
  });

  it('returns 410 from /api/flights/offers/:id if offer is expired upstream', async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 410,
      json: async () => ({ errors: [{ message: 'Offer expired' }] }),
    });

    const res = await handleFlightApiRequest({
      method: 'GET',
      url: '/api/flights/offers/off_expired',
      accessToken: 'token_12345',
      fetchImpl: mockFetch,
    });

    expect(res.status).toBe(410);
    expect(res.payload.error).toBe('OFFER_EXPIRED');
  });
});

describe('Phase 4.1: Frontend verifyOffer Service - Unit Tests', () => {
  it('falls back seamlessly to local mock flight when id is a mock flight ID', async () => {
    const result = await verifyOffer('AI101');
    expect(result.success).toBe(true);
    expect(result.flight.flightNumber).toBe('AI-101');
    expect(result.flight.airline).toBe('Air India');
  });

  it('calls backend verification endpoint for Duffel off_ ID and caches result', async () => {
    const mockVerifiedFlight = {
      id: 'off_live_verified',
      airline: 'Air India',
      flightNumber: 'AI-101',
      price: 5200,
      from: 'DEL',
      to: 'BOM',
    };

    const originalFetch = globalThis.fetch;
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        success: true,
        verified: true,
        offerId: 'off_live_verified',
        flight: mockVerifiedFlight,
      }),
    });

    try {
      const result = await verifyOffer('off_live_verified', { cabinClass: 'Economy' });
      expect(result.success).toBe(true);
      expect(result.flight.id).toBe('off_live_verified');
      expect(result.flight.price).toBe(5200);

      // Verify that getFlightById now returns this verified flight!
      const cached = getFlightById('off_live_verified');
      expect(cached).not.toBeNull();
      expect(cached.id).toBe('off_live_verified');
    } finally {
      globalThis.fetch = originalFetch;
    }
  });
});

describe('Duffel Normalization - Unit Tests', () => {
  it('formats ISO 8601 duration string into Xh Ym', () => {
    expect(formatDuration('PT2H15M')).toBe('2h 15m');
    expect(formatDuration('PT45M')).toBe('0h 45m');
    expect(formatDuration('P0Y0M0DT3H30M0S')).toBe('3h 30m');
    expect(formatDuration('', 5400000)).toBe('1h 30m');
  });

  it('formats ISO datetime into 12-hour AM/PM string', () => {
    expect(formatTime('2026-10-15T08:00:00')).toBe('08:00 AM');
    expect(formatTime('2026-10-15T15:30:00')).toBe('03:30 PM');
    expect(formatTime('2026-10-15T00:15:00')).toBe('12:15 AM');
  });

  it('extracts layover details for multi-segment flights', () => {
    const segments = [
      {
        destination: { iata_code: 'AMD', city_name: 'Ahmedabad' },
        arriving_at: '2026-10-15T10:00:00',
      },
      {
        origin: { iata_code: 'AMD', city_name: 'Ahmedabad' },
        departing_at: '2026-10-15T10:45:00',
      },
    ];
    const layover = extractLayover(segments);
    expect(layover).toBe('45m layover in Ahmedabad (AMD)');
  });

  it('normalizes a complete Duffel offer into the FlyEasy flight schema', () => {
    const rawOffer = {
      id: 'off_sample_01',
      total_amount: '5420.00',
      total_currency: 'INR',
      owner: { name: 'IndiGo', iata_code: '6E' },
      slices: [
        {
          duration: 'PT2H15M',
          segments: [
            {
              origin: { iata_code: 'DEL', city_name: 'Delhi' },
              destination: { iata_code: 'BOM', city_name: 'Mumbai' },
              departing_at: '2026-10-15T08:00:00',
              arriving_at: '2026-10-15T10:15:00',
              operating_carrier: { name: 'IndiGo', iata_code: '6E' },
              operating_carrier_flight_number: '204',
              aircraft: { name: 'Airbus A321neo' },
            },
          ],
        },
      ],
    };

    const normalized = normalizeDuffelOffer(rawOffer, 'Economy');
    expect(normalized).toMatchObject({
      id: 'off_sample_01',
      offerId: 'off_sample_01',
      airline: 'IndiGo',
      logo: '✈️',
      flightNumber: '6E-204',
      from: 'DEL',
      fromCity: 'Delhi',
      to: 'BOM',
      toCity: 'Mumbai',
      departureTime: '08:00 AM',
      arrivalTime: '10:15 AM',
      duration: '2h 15m',
      stops: 'Non-stop',
      price: 5420,
      currency: 'INR',
      aircraft: 'Airbus A321neo',
    });
  });
});

describe('Backend Flight Routes - Unit Tests', () => {
  it('responds with configured status on /api/flights/status', async () => {
    const resWithout = await handleFlightApiRequest({
      method: 'GET',
      url: '/api/flights/status',
      accessToken: '',
    });
    expect(resWithout.status).toBe(200);
    expect(resWithout.payload.configured).toBe(false);

    const resWith = await handleFlightApiRequest({
      method: 'GET',
      url: '/api/flights/status',
      accessToken: 'valid_token_xyz',
    });
    expect(resWith.status).toBe(200);
    expect(resWith.payload.configured).toBe(true);
  });

  it('returns 400 for invalid query parameters on /api/flights/search', async () => {
    const res = await handleFlightApiRequest({
      method: 'GET',
      url: '/api/flights/search?origin=DEL&destination=DEL&departureDate=2026-10-15',
      accessToken: 'some_token',
    });
    expect(res.status).toBe(400);
    expect(res.payload.error).toBe('SAME_ORIGIN_DESTINATION');
  });

  it('returns 503 if access token is not configured on the server', async () => {
    const res = await handleFlightApiRequest({
      method: 'GET',
      url: '/api/flights/search?origin=DEL&destination=BOM&departureDate=2026-10-15',
      accessToken: '',
    });
    expect(res.status).toBe(503);
    expect(res.payload.error).toBe('NO_ACCESS_TOKEN');
  });
});

describe('Phase 4.2: Duffel Seat Map Service - Unit Tests', () => {
  it('rejects getDuffelSeatMaps when offerId is missing or empty', async () => {
    const result = await getDuffelSeatMaps('', { accessToken: 'valid_token' });
    expect(result.success).toBe(false);
    expect(result.error).toBe('INVALID_OFFER_ID');
  });

  it('rejects getDuffelSeatMaps when accessToken is missing', async () => {
    const result = await getDuffelSeatMaps('off_12345', { accessToken: '' });
    expect(result.success).toBe(false);
    expect(result.error).toBe('NO_ACCESS_TOKEN');
  });

  it('successfully retrieves real seat maps from Duffel GET /air/seat_maps?offer_id=...', async () => {
    const mockRawSeatMap = {
      id: 'sea_sample_01',
      slice_id: 'sli_sample_01',
      segment_id: 'seg_sample_01',
      cabins: [
        {
          cabin_class: 'economy',
          deck: 0,
          aisles: 1,
          rows: [
            {
              sections: [
                {
                  elements: [
                    {
                      id: 'ele_1',
                      type: 'seat',
                      designator: '12A',
                      available_services: [
                        {
                          id: 'ase_service_12A',
                          total_amount: '25.00',
                          total_currency: 'GBP',
                          passenger_id: 'pas_1',
                        },
                      ],
                    },
                    {
                      id: 'ele_2',
                      type: 'seat',
                      designator: '12B',
                      available_services: [],
                    },
                  ],
                },
              ],
            },
          ],
        },
      ],
    };

    let capturedUrl = '';
    let capturedHeaders = {};

    const mockFetch = vi.fn().mockImplementation(async (url, init) => {
      capturedUrl = url;
      capturedHeaders = init.headers;
      return {
        ok: true,
        status: 200,
        json: async () => ({ data: [mockRawSeatMap] }),
      };
    });

    const result = await getDuffelSeatMaps('off_valid_test', {
      accessToken: 'duffel_secret_token_abc',
      fetchImpl: mockFetch,
    });

    expect(result.success).toBe(true);
    expect(capturedUrl).toBe('https://api.duffel.com/air/seat_maps?offer_id=off_valid_test');
    expect(capturedHeaders.Authorization).toBe('Bearer duffel_secret_token_abc');
    expect(capturedHeaders['Duffel-Version']).toBe('v2');
    expect(result.seatMaps).toHaveLength(1);
    expect(result.seatMaps[0].id).toBe('sea_sample_01');
  });

  it('gracefully handles empty seat map response (data: []) without error', async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ data: [] }),
    });

    const result = await getDuffelSeatMaps('off_no_seat_map', {
      accessToken: 'valid_token_xyz',
      fetchImpl: mockFetch,
    });

    expect(result.success).toBe(true);
    expect(result.seatMaps).toEqual([]);
  });

  it('handles Duffel 404/410 expired offer error cleanly', async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 410,
      json: async () => ({ errors: [{ message: 'Offer expired' }] }),
    });

    const result = await getDuffelSeatMaps('off_expired_offer', {
      accessToken: 'valid_token_xyz',
      fetchImpl: mockFetch,
    });

    expect(result.success).toBe(false);
    expect(result.error).toBe('OFFER_EXPIRED');
  });

  it('handles Duffel 422 seat map unavailable response cleanly as hasSeatMaps: false', async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 422,
      json: async () => ({
        errors: [{ code: 'seat_map_unavailable', message: 'No seat map is available for this flight.' }],
      }),
    });

    const result = await getDuffelSeatMaps('off_india_no_seats', {
      accessToken: 'valid_token_xyz',
      fetchImpl: mockFetch,
    });

    expect(result.success).toBe(true);
    expect(result.hasSeatMaps).toBe(false);
    expect(result.seatMaps).toEqual([]);
  });

  it('handles Duffel 401/403 authentication failures without misclassifying as unavailable seats', async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 401,
      json: async () => ({ errors: [{ message: 'The access token provided is invalid.' }] }),
    });

    const result = await getDuffelSeatMaps('off_any', {
      accessToken: 'bad_token',
      fetchImpl: mockFetch,
    });

    expect(result.success).toBe(false);
    expect(result.error).toBe('AUTH_FAILED');
  });

  it('handles Duffel 429 rate limit errors without misclassifying as unavailable seats', async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 429,
      json: async () => ({ errors: [{ message: 'Rate limit exceeded' }] }),
    });

    const result = await getDuffelSeatMaps('off_any', {
      accessToken: 'valid_token_xyz',
      fetchImpl: mockFetch,
    });

    expect(result.success).toBe(false);
    expect(result.error).toBe('RATE_LIMITED');
  });
});

describe('Phase 4.2: Duffel Seat Map Normalization - Unit Tests', () => {
  it('normalizes Duffel seat map elements and marks availability correctly', () => {
    const rawSeatMap = {
      id: 'sea_101',
      slice_id: 'sli_101',
      segment_id: 'seg_101',
      cabins: [
        {
          cabin_class: 'economy',
          deck: 0,
          aisles: 1,
          rows: [
            {
              sections: [
                {
                  elements: [
                    {
                      id: 'ele_avail',
                      type: 'seat',
                      designator: '15A',
                      available_services: [
                        {
                          id: 'ase_seat_15A',
                          total_amount: '30.00',
                          total_currency: 'EUR',
                          passenger_id: 'pas_01',
                        },
                      ],
                      disclosures: ['Window seat'],
                    },
                    {
                      id: 'ele_unavail',
                      type: 'seat',
                      designator: '15B',
                      available_services: [],
                    },
                    {
                      id: 'ele_empty',
                      type: 'empty',
                    },
                  ],
                },
              ],
            },
          ],
        },
      ],
    };

    const normalized = normalizeDuffelSeatMap(rawSeatMap);
    expect(normalized).toBeDefined();
    expect(normalized.id).toBe('sea_101');
    expect(normalized.segmentId).toBe('seg_101');

    const elements = normalized.cabins[0].rows[0].sections[0];
    expect(elements).toHaveLength(3);

    // Available seat
    expect(elements[0]).toMatchObject({
      designator: '15A',
      type: 'seat',
      available: true,
      serviceId: 'ase_seat_15A',
      price: 30,
      currency: 'EUR',
      passengerId: 'pas_01',
      disclosures: ['Window seat'],
    });

    // Booked/occupied seat
    expect(elements[1]).toMatchObject({
      designator: '15B',
      type: 'seat',
      available: false,
      serviceId: null,
      price: 0,
    });

    // Empty element
    expect(elements[2].type).toBe('empty');
    expect(elements[2].available).toBe(false);
  });
});

describe('Phase 4.2: Backend Seat Map Endpoint (/api/flights/offers/:id/seat-maps) - Unit Tests', () => {
  it('returns 503 if access token is unconfigured', async () => {
    const res = await handleFlightApiRequest({
      method: 'GET',
      url: '/api/flights/offers/off_sample/seat-maps',
      accessToken: '',
    });

    expect(res.status).toBe(503);
    expect(res.payload.error).toBe('NO_ACCESS_TOKEN');
  });

  it('returns 200 with normalized seat maps when Duffel returns data', async () => {
    const mockRawSeatMap = {
      id: 'sea_live_01',
      segment_id: 'seg_live_01',
      cabins: [
        {
          cabin_class: 'economy',
          rows: [
            {
              sections: [
                {
                  elements: [
                    {
                      type: 'seat',
                      designator: '1A',
                      available_services: [{ id: 'ase_1A', total_amount: '0.00', total_currency: 'INR' }],
                    },
                  ],
                },
              ],
            },
          ],
        },
      ],
    };

    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ data: [mockRawSeatMap] }),
    });

    const res = await handleFlightApiRequest({
      method: 'GET',
      url: '/api/flights/offers/off_real_offer/seat-maps',
      accessToken: 'valid_token_xyz',
      fetchImpl: mockFetch,
    });

    expect(res.status).toBe(200);
    expect(res.payload.success).toBe(true);
    expect(res.payload.hasSeatMaps).toBe(true);
    expect(res.payload.seatMaps).toHaveLength(1);
    expect(res.payload.seatMaps[0].id).toBe('sea_live_01');
  });

  it('returns 200 with hasSeatMaps: false when Duffel returns empty array data: []', async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ data: [] }),
    });

    const res = await handleFlightApiRequest({
      method: 'GET',
      url: '/api/flights/offers/off_no_seats/seat-maps',
      accessToken: 'valid_token_xyz',
      fetchImpl: mockFetch,
    });

    expect(res.status).toBe(200);
    expect(res.payload.success).toBe(true);
    expect(res.payload.hasSeatMaps).toBe(false);
    expect(res.payload.seatMaps).toEqual([]);
  });

  it('returns 200 with hasSeatMaps: false when Duffel returns 422 seat_map_unavailable', async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 422,
      json: async () => ({
        errors: [{ code: 'seat_map_unavailable', message: 'No seat map is available for this flight.' }],
      }),
    });

    const res = await handleFlightApiRequest({
      method: 'GET',
      url: '/api/flights/offers/off_indigo_no_seats/seat-maps',
      accessToken: 'valid_token_xyz',
      fetchImpl: mockFetch,
    });

    expect(res.status).toBe(200);
    expect(res.payload.success).toBe(true);
    expect(res.payload.hasSeatMaps).toBe(false);
    expect(res.payload.seatMaps).toEqual([]);
  });

  it('returns 401 from seat-map route when Duffel authentication fails', async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 401,
      json: async () => ({ errors: [{ message: 'Unauthorized' }] }),
    });

    const res = await handleFlightApiRequest({
      method: 'GET',
      url: '/api/flights/offers/off_sample/seat-maps',
      accessToken: 'bad_token',
      fetchImpl: mockFetch,
    });

    expect(res.status).toBe(401);
    expect(res.payload.success).toBe(false);
    expect(res.payload.error).toBe('AUTH_FAILED');
  });

  it('returns 429 from seat-map route when Duffel rate limit is exceeded', async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 429,
      json: async () => ({ errors: [{ message: 'Rate limit' }] }),
    });

    const res = await handleFlightApiRequest({
      method: 'GET',
      url: '/api/flights/offers/off_sample/seat-maps',
      accessToken: 'valid_token_xyz',
      fetchImpl: mockFetch,
    });

    expect(res.status).toBe(429);
    expect(res.payload.success).toBe(false);
    expect(res.payload.error).toBe('RATE_LIMITED');
  });
});

describe('Phase 4.2: Frontend getSeatMaps Service - Unit Tests', () => {
  it('returns isMock: true for offline/mock flight IDs', async () => {
    const result = await getSeatMaps('AI101');
    expect(result.success).toBe(true);
    expect(result.isMock).toBe(true);
    expect(result.hasSeatMaps).toBe(false);
  });

  it('calls backend endpoint for Duffel off_ ID and returns seat maps', async () => {
    const originalFetch = globalThis.fetch;
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        success: true,
        hasSeatMaps: true,
        offerId: 'off_duffel_123',
        seatMaps: [{ id: 'sea_duffel_123', segmentId: 'seg_1' }],
      }),
    });

    try {
      const result = await getSeatMaps('off_duffel_123');
      expect(result.success).toBe(true);
      expect(result.hasSeatMaps).toBe(true);
      expect(result.seatMaps).toHaveLength(1);
    } finally {
      globalThis.fetch = originalFetch;
    }
  });
});

describe('Phase 4.3: Duffel Order Creation Service - Unit Tests', () => {
  const mockValidOffer = {
    id: 'off_order_test_123',
    total_amount: '5000.00',
    total_currency: 'INR',
    owner: { name: 'IndiGo', iata_code: '6E' },
    passengers: [{ id: 'pas_offer_pax_1', type: 'adult' }],
  };

  const mockSeatMapWithService = {
    id: 'sea_sm_1',
    cabins: [
      {
        rows: [
          {
            sections: [
              {
                elements: [
                  {
                    type: 'seat',
                    designator: '12A',
                    available_services: [
                      {
                        id: 'ase_seat_12A',
                        total_amount: '500.00',
                        total_currency: 'INR',
                      },
                    ],
                  },
                ],
              },
            ],
          },
        ],
      },
    ],
  };

  it('rejects createDuffelOrder when accessToken is missing', async () => {
    const res = await createDuffelOrder(
      { offerId: 'off_123', passengers: [{ fullName: 'Aarav Sharma' }] },
      { accessToken: '' }
    );
    expect(res.success).toBe(false);
    expect(res.error).toBe('NO_ACCESS_TOKEN');
  });

  it('rejects createDuffelOrder when offerId is missing or empty', async () => {
    const res = await createDuffelOrder(
      { offerId: '', passengers: [{ fullName: 'Aarav Sharma' }] },
      { accessToken: 'valid_token' }
    );
    expect(res.success).toBe(false);
    expect(res.error).toBe('INVALID_OFFER_ID');
  });

  it('rejects createDuffelOrder when passengers array is empty or invalid', async () => {
    const res = await createDuffelOrder(
      { offerId: 'off_123', passengers: [] },
      { accessToken: 'valid_token' }
    );
    expect(res.success).toBe(false);
    expect(res.error).toBe('INVALID_PASSENGERS');
  });

  it('handles expired/unavailable offer (404/410) during order creation', async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 410,
      json: async () => ({ errors: [{ message: 'Offer expired' }] }),
    });

    const res = await createDuffelOrder(
      { offerId: 'off_expired_456', passengers: [{ fullName: 'Aarav Sharma', email: 'a@b.com', phone: '9876543210' }] },
      { accessToken: 'valid_token', fetchImpl: mockFetch }
    );

    expect(res.success).toBe(false);
    expect(res.error).toBe('OFFER_EXPIRED');
  });

  it('validates passenger data: rejects missing full name', async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ data: mockValidOffer }),
    });

    const res = await createDuffelOrder(
      {
        offerId: 'off_order_test_123',
        passengers: [{ fullName: '', email: 'aarav@example.com', phone: '9876543210', age: 25 }],
      },
      { accessToken: 'valid_token', fetchImpl: mockFetch }
    );

    expect(res.success).toBe(false);
    expect(res.error).toBe('INVALID_PASSENGER_DATA');
    expect(res.message).toMatch(/name is required/i);
  });

  it('validates passenger data: rejects invalid email address', async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ data: mockValidOffer }),
    });

    const res = await createDuffelOrder(
      {
        offerId: 'off_order_test_123',
        passengers: [{ fullName: 'Aarav Sharma', email: 'invalid-email', phone: '9876543210', age: 25 }],
      },
      { accessToken: 'valid_token', fetchImpl: mockFetch }
    );

    expect(res.success).toBe(false);
    expect(res.error).toBe('INVALID_PASSENGER_DATA');
    expect(res.message).toMatch(/valid email/i);
  });

  it('validates passenger data: rejects phone with fewer than 10 digits', async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ data: mockValidOffer }),
    });

    const res = await createDuffelOrder(
      {
        offerId: 'off_order_test_123',
        passengers: [{ fullName: 'Aarav Sharma', email: 'aarav@example.com', phone: '12345', age: 25 }],
      },
      { accessToken: 'valid_token', fetchImpl: mockFetch }
    );

    expect(res.success).toBe(false);
    expect(res.error).toBe('INVALID_PASSENGER_DATA');
    expect(res.message).toMatch(/phone number/i);
  });

  it('validates passenger data: rejects invalid age', async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ data: mockValidOffer }),
    });

    const res = await createDuffelOrder(
      {
        offerId: 'off_order_test_123',
        passengers: [{ fullName: 'Aarav Sharma', email: 'aarav@example.com', phone: '9876543210', age: 150 }],
      },
      { accessToken: 'valid_token', fetchImpl: mockFetch }
    );

    expect(res.success).toBe(false);
    expect(res.error).toBe('INVALID_PASSENGER_DATA');
    expect(res.message).toMatch(/valid age/i);
  });

  it('validates passenger count mismatch against offer', async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ data: mockValidOffer }), // expects 1 passenger
    });

    const res = await createDuffelOrder(
      {
        offerId: 'off_order_test_123',
        passengers: [
          { fullName: 'Passenger One', email: 'p1@example.com', phone: '9876543210', age: 25 },
          { fullName: 'Passenger Two', email: 'p2@example.com', phone: '9876543211', age: 30 },
        ],
      },
      { accessToken: 'valid_token', fetchImpl: mockFetch }
    );

    expect(res.success).toBe(false);
    expect(res.error).toBe('PASSENGER_COUNT_MISMATCH');
    expect(res.message).toMatch(/expects 1 passenger\(s\), but received 2/i);
  });

  it('correctly maps verified Duffel passenger ID to order payload', async () => {
    let capturedBody = null;

    const mockFetch = vi.fn().mockImplementation(async (url, init) => {
      if (url.includes('/air/offers/')) {
        return {
          ok: true,
          status: 200,
          json: async () => ({ data: mockValidOffer }),
        };
      }
      if (url.includes('/air/orders')) {
        capturedBody = JSON.parse(init.body);
        return {
          ok: true,
          status: 200,
          json: async () => ({
            data: {
              id: 'ord_created_001',
              booking_reference: 'FLY123',
              total_amount: '5000.00',
              total_currency: 'INR',
              created_at: '2026-10-15T10:00:00Z',
              passengers: [
                {
                  id: 'pas_offer_pax_1',
                  given_name: 'Aarav',
                  family_name: 'Sharma',
                  email: 'aarav@example.com',
                  phone_number: '+919876543210',
                },
              ],
            },
          }),
        };
      }
      return { ok: false, status: 404 };
    });

    const res = await createDuffelOrder(
      {
        offerId: 'off_order_test_123',
        passengers: [
          {
            fullName: 'Aarav Sharma',
            gender: 'Male',
            age: 28,
            email: 'aarav@example.com',
            phone: '+919876543210',
          },
        ],
      },
      { accessToken: 'valid_token', fetchImpl: mockFetch }
    );

    expect(res.success).toBe(true);
    expect(capturedBody).not.toBeNull();
    expect(capturedBody.data.selected_offers).toEqual(['off_order_test_123']);
    // Verify mapped passenger ID matches the live offer passenger ID!
    expect(capturedBody.data.passengers[0].id).toBe('pas_offer_pax_1');
    expect(capturedBody.data.passengers[0].given_name).toBe('Aarav');
    expect(capturedBody.data.passengers[0].family_name).toBe('Sharma');
    expect(capturedBody.data.passengers[0].phone_number).toBe('+919876543210');
    expect(capturedBody.data.passengers[0].gender).toBe('m');
    expect(capturedBody.data.passengers[0].title).toBe('mr');
    // Balance payment
    expect(capturedBody.data.payments[0]).toEqual({
      type: 'balance',
      currency: 'INR',
      amount: '5000.00',
    });
  });

  it('includes seat service in order payload when selected and adjusts verified total', async () => {
    let capturedBody = null;

    const mockFetch = vi.fn().mockImplementation(async (url, init) => {
      if (url.includes('/air/offers/')) {
        return {
          ok: true,
          status: 200,
          json: async () => ({ data: mockValidOffer }),
        };
      }
      if (url.includes('/air/seat_maps')) {
        return {
          ok: true,
          status: 200,
          json: async () => ({ data: [mockSeatMapWithService] }),
        };
      }
      if (url.includes('/air/orders')) {
        capturedBody = JSON.parse(init.body);
        return {
          ok: true,
          status: 200,
          json: async () => ({
            data: {
              id: 'ord_with_seat_002',
              booking_reference: 'SEAT99',
              total_amount: '5500.00',
              total_currency: 'INR',
              services: [{ id: 'ase_seat_12A', quantity: 1 }],
            },
          }),
        };
      }
      return { ok: false, status: 404 };
    });

    const res = await createDuffelOrder(
      {
        offerId: 'off_order_test_123',
        passengers: [
          { fullName: 'Aarav Sharma', gender: 'Male', age: 28, email: 'aarav@example.com', phone: '9876543210' },
        ],
        services: ['ase_seat_12A'],
      },
      { accessToken: 'valid_token', fetchImpl: mockFetch }
    );

    expect(res.success).toBe(true);
    expect(capturedBody.data.services).toEqual([{ id: 'ase_seat_12A', quantity: 1 }]);
    // 5000 base + 500 seat = 5500.00
    expect(capturedBody.data.payments[0].amount).toBe('5500.00');
  });

  it('does NOT include fake seat service when no seat is selected', async () => {
    let capturedBody = null;

    const mockFetch = vi.fn().mockImplementation(async (url, init) => {
      if (url.includes('/air/offers/')) {
        return { ok: true, status: 200, json: async () => ({ data: mockValidOffer }) };
      }
      if (url.includes('/air/orders')) {
        capturedBody = JSON.parse(init.body);
        return {
          ok: true,
          status: 200,
          json: async () => ({
            data: {
              id: 'ord_no_seat_003',
              total_amount: '5000.00',
              total_currency: 'INR',
            },
          }),
        };
      }
      return { ok: false, status: 404 };
    });

    const res = await createDuffelOrder(
      {
        offerId: 'off_order_test_123',
        passengers: [
          { fullName: 'Aarav Sharma', gender: 'Male', age: 28, email: 'aarav@example.com', phone: '9876543210' },
        ],
        services: [],
      },
      { accessToken: 'valid_token', fetchImpl: mockFetch }
    );

    expect(res.success).toBe(true);
    expect(capturedBody.data.services).toBeUndefined();
    expect(capturedBody.data.payments[0].amount).toBe('5000.00');
  });

  it('rejects order creation when an invalid seat service ID is supplied', async () => {
    const mockFetch = vi.fn().mockImplementation(async (url) => {
      if (url.includes('/air/offers/')) {
        return { ok: true, status: 200, json: async () => ({ data: mockValidOffer }) };
      }
      if (url.includes('/air/seat_maps')) {
        return {
          ok: true,
          status: 200,
          json: async () => ({ data: [mockSeatMapWithService] }),
        };
      }
      return { ok: false, status: 404 };
    });

    const res = await createDuffelOrder(
      {
        offerId: 'off_order_test_123',
        passengers: [
          { fullName: 'Aarav Sharma', gender: 'Male', age: 28, email: 'aarav@example.com', phone: '9876543210' },
        ],
        services: ['ase_non_existent_seat'],
      },
      { accessToken: 'valid_token', fetchImpl: mockFetch }
    );

    expect(res.success).toBe(false);
    expect(res.error).toBe('INVALID_SERVICE_ID');
  });

  it('handles Duffel API order failure (422) without leaking access token', async () => {
    const mockFetch = vi.fn().mockImplementation(async (url) => {
      if (url.includes('/air/offers/')) {
        return { ok: true, status: 200, json: async () => ({ data: mockValidOffer }) };
      }
      if (url.includes('/air/orders')) {
        return {
          ok: false,
          status: 422,
          json: async () => ({
            errors: [{ message: 'Airline rejected passenger title format' }],
          }),
        };
      }
      return { ok: false, status: 404 };
    });

    const res = await createDuffelOrder(
      {
        offerId: 'off_order_test_123',
        passengers: [
          { fullName: 'Aarav Sharma', gender: 'Male', age: 28, email: 'aarav@example.com', phone: '9876543210' },
        ],
      },
      { accessToken: 'super_secret_duffel_token_12345', fetchImpl: mockFetch }
    );

    expect(res.success).toBe(false);
    expect(res.error).toBe('DUFFEL_ORDER_ERROR_422');
    expect(res.message).toBe('Airline rejected passenger title format');
    expect(JSON.stringify(res)).not.toContain('super_secret_duffel_token_12345');
  });
});

describe('Phase 4.3: Backend Orders Route (POST /api/flights/orders) - Unit Tests', () => {
  it('returns 503 from POST /api/flights/orders when access token is unconfigured', async () => {
    const res = await handleFlightApiRequest({
      method: 'POST',
      url: '/api/flights/orders',
      body: JSON.stringify({ offerId: 'off_test', passengers: [{ fullName: 'Test Pax' }] }),
      accessToken: '',
    });

    expect(res.status).toBe(503);
    expect(res.payload.error).toBe('NO_ACCESS_TOKEN');
  });

  it('returns 400 from POST /api/flights/orders when body is invalid JSON', async () => {
    const res = await handleFlightApiRequest({
      method: 'POST',
      url: '/api/flights/orders',
      body: 'invalid-json-string{',
      accessToken: 'valid_token',
    });

    expect(res.status).toBe(400);
    expect(res.payload.error).toBe('INVALID_JSON');
  });

  it('returns 400 from POST /api/flights/orders when offerId is missing', async () => {
    const res = await handleFlightApiRequest({
      method: 'POST',
      url: '/api/flights/orders',
      body: JSON.stringify({ passengers: [{ fullName: 'Test Pax' }] }),
      accessToken: 'valid_token',
    });

    expect(res.status).toBe(400);
    expect(res.payload.error).toBe('INVALID_OFFER_ID');
  });

  it('returns 200 with sanitized order on successful Duffel order creation', async () => {
    const mockOrderRaw = {
      id: 'ord_duffel_999',
      booking_reference: 'ABCDEF',
      total_amount: '4500.00',
      total_currency: 'INR',
      created_at: '2026-10-15T12:00:00Z',
      live_mode: false,
      passengers: [
        {
          id: 'pas_1',
          given_name: 'Aarav',
          family_name: 'Sharma',
          email: 'aarav@example.com',
          phone_number: '+919876543210',
        },
      ],
      slices: [],
      owner: { name: 'IndiGo', iata_code: '6E' },
    };

    const mockFetch = vi.fn().mockImplementation(async (url) => {
      if (url.includes('/air/offers/')) {
        return {
          ok: true,
          status: 200,
          json: async () => ({
            data: {
              id: 'off_live_999',
              total_amount: '4500.00',
              total_currency: 'INR',
              owner: { name: 'IndiGo' },
              passengers: [{ id: 'pas_1', type: 'adult' }],
            },
          }),
        };
      }
      if (url.includes('/air/orders')) {
        return {
          ok: true,
          status: 200,
          json: async () => ({ data: mockOrderRaw }),
        };
      }
      return { ok: false, status: 404 };
    });

    const res = await handleFlightApiRequest({
      method: 'POST',
      url: '/api/flights/orders',
      body: JSON.stringify({
        offerId: 'off_live_999',
        passengers: [
          { fullName: 'Aarav Sharma', email: 'aarav@example.com', phone: '9876543210', age: 28 },
        ],
      }),
      accessToken: 'valid_token',
      fetchImpl: mockFetch,
    });

    expect(res.status).toBe(200);
    expect(res.payload.success).toBe(true);
    expect(res.payload.order).toMatchObject({
      id: 'ord_duffel_999',
      bookingReference: 'ABCDEF',
      totalAmount: '4500.00',
      totalCurrency: 'INR',
      status: 'Confirmed',
      liveMode: false,
    });
    expect(res.payload.order.passengers[0].fullName).toBe('Aarav Sharma');
  });
});

describe('Phase 4.3: Frontend createFlightOrder Service - Unit Tests', () => {
  it('returns mock order immediately for mock flight IDs (non-Duffel)', async () => {
    const res = await createFlightOrder({
      offerId: 'AI101',
      passengers: [{ fullName: 'Aarav Sharma' }],
    });

    expect(res.success).toBe(true);
    expect(res.isMock).toBe(true);
    expect(res.order.id).toMatch(/^MOCK-/);
  });

  it('calls POST /api/flights/orders for Duffel off_ ID and returns order', async () => {
    const originalFetch = globalThis.fetch;
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        success: true,
        order: {
          id: 'ord_client_001',
          bookingReference: 'REF987',
          totalAmount: '5200.00',
          totalCurrency: 'INR',
        },
      }),
    });

    try {
      const res = await createFlightOrder({
        offerId: 'off_client_test',
        passengers: [{ fullName: 'Aarav Sharma', email: 'a@b.com', phone: '9876543210', age: 25 }],
        services: ['ase_service_1'],
      });

      expect(res.success).toBe(true);
      expect(res.order.id).toBe('ord_client_001');
      expect(res.order.bookingReference).toBe('REF987');
    } finally {
      globalThis.fetch = originalFetch;
    }
  });
});

