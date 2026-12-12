// Main frontend flight-data interface.
//
// Proxies search requests to the FlyEasy backend (/api/flights/search),
// which communicates with Duffel server-side without exposing credentials.
//
// Fallback & reference data:
// Retains `mockFlights.js` as an offline/reference fallback when Duffel credentials
// are not yet configured or for offline test verification.

import { CITIES, INITIAL_FLIGHTS } from '../data/mockFlights.js';
import { getAirportByCode } from '../data/airports.js';

let activeFlights = [...INITIAL_FLIGHTS];

export function getCities() {
  return CITIES;
}

export function getAllFlights() {
  return activeFlights.length > 0 ? activeFlights : INITIAL_FLIGHTS;
}

export function setActiveFlights(flights) {
  if (Array.isArray(flights)) {
    activeFlights = flights;
  }
}

export function getFlightById(id) {
  return (
    activeFlights.find((flight) => flight.id === id) ||
    INITIAL_FLIGHTS.find((flight) => flight.id === id) ||
    null
  );
}

/** Flights matching a route, in dataset order. */
export function findFlights(from, to) {
  return getAllFlights().filter((flight) => flight.from === from && flight.to === to);
}

/** Alternative flights on the same route (used by Chaos Mode). */
export function findAlternativeFlights(from, to, excludeFlightNumber) {
  return getAllFlights().filter(
    (flight) =>
      flight.from === from && flight.to === to && flight.flightNumber !== excludeFlightNumber
  );
}

export function getCityName(code) {
  const airport = getAirportByCode(code);
  if (airport) return airport.city;
  const city = CITIES.find((c) => c.code === code);
  return city ? (city.city || city.name) : code;
}

/**
 * Searches flights via the backend Duffel proxy endpoint.
 *
 * @param {Object} searchParams { from, to, departDate, returnDate, tripType, passengers, cabinClass }
 * @returns {Promise<{ success: boolean, flights: Array, count: number, error?: string, message?: string }>}
 */
export async function searchFlights({
  from,
  to,
  departDate,
  returnDate,
  tripType,
  passengers = 1,
  cabinClass = 'Economy',
}) {
  const params = new URLSearchParams({
    origin: from || '',
    destination: to || '',
    departureDate: departDate || '',
    passengers: String(passengers || 1),
    cabinClass: cabinClass || 'Economy',
  });

  if (returnDate) {
    params.set('returnDate', returnDate);
  }
  if (tripType) {
    params.set('tripType', tripType);
  }

  try {
    const res = await fetch(`/api/flights/search?${params.toString()}`, {
      headers: {
        Accept: 'application/json',
      },
    });

    const data = await res.json();

    if (!res.ok || !data.success) {
      return {
        success: false,
        flights: [],
        count: 0,
        error: data.error || `HTTP_${res.status}`,
        message: data.message || 'Unable to load flights from flight service.',
      };
    }

    const flights = Array.isArray(data.flights) ? data.flights : [];
    activeFlights = flights;

    return {
      success: true,
      flights,
      count: flights.length,
      offerRequestId: data.offerRequestId,
    };
  } catch (err) {
    return {
      success: false,
      flights: [],
      count: 0,
      error: 'NETWORK_ERROR',
      message: 'Failed to connect to the flight search service. Please check your network connection.',
    };
  }
}

/**
 * Verifies a selected Duffel flight offer and retrieves current live pricing.
 *
 * @param {string} offerId Real Duffel offer ID (e.g. "off_0000Ak...")
 * @param {Object} options { cabinClass }
 * @returns {Promise<{ success: boolean, flight?: Object, offerId?: string, expiresAt?: string, error?: string, message?: string }>}
 */
export async function verifyOffer(offerId, { cabinClass = 'Economy' } = {}) {
  if (!offerId || typeof offerId !== 'string') {
    return {
      success: false,
      error: 'INVALID_OFFER_ID',
      message: 'A valid offer ID is required for verification.',
    };
  }

  const cleanId = offerId.trim();

  // If this is a mock flight ID (not a Duffel offer ID starting with "off_"),
  // return existing cached/mock flight directly to preserve offline fallback.
  if (!cleanId.startsWith('off_')) {
    const local = getFlightById(cleanId);
    if (local) {
      return { success: true, verified: true, flight: local, offerId: cleanId };
    }
  }

  try {
    const res = await fetch(
      `/api/flights/offers/${encodeURIComponent(cleanId)}?cabinClass=${encodeURIComponent(cabinClass)}`,
      {
        headers: { Accept: 'application/json' },
      }
    );

    const data = await res.json();

    if (!res.ok || !data.success) {
      return {
        success: false,
        error: data.error || `HTTP_${res.status}`,
        message: data.message || 'Unable to verify flight offer with airline service.',
      };
    }

    const verifiedFlight = data.flight;

    // Cache the verified flight in activeFlights
    if (verifiedFlight) {
      const idx = activeFlights.findIndex((f) => f.id === verifiedFlight.id || f.offerId === verifiedFlight.id);
      if (idx !== -1) {
        activeFlights[idx] = verifiedFlight;
      } else {
        activeFlights = [verifiedFlight, ...activeFlights];
      }
    }

    return {
      success: true,
      verified: true,
      flight: verifiedFlight,
      offerId: data.offerId || cleanId,
      expiresAt: data.expiresAt || null,
    };
  } catch (err) {
    return {
      success: false,
      error: 'NETWORK_ERROR',
      message: 'Failed to verify flight price due to a network connection error.',
    };
  }
}

/**
 * Retrieves seat maps for a given flight/offer ID.
 *
 * @param {string} offerId Real Duffel offer ID (e.g. "off_0000Ak...") or mock ID
 * @returns {Promise<{ success: boolean, hasSeatMaps: boolean, isMock?: boolean, seatMaps: Array, error?: string, message?: string }>}
 */
export async function getSeatMaps(offerId) {
  if (!offerId || typeof offerId !== 'string') {
    return {
      success: false,
      hasSeatMaps: false,
      seatMaps: [],
      error: 'INVALID_OFFER_ID',
      message: 'A valid offer ID is required to retrieve seat maps.',
    };
  }

  const cleanId = offerId.trim();

  // If this is a mock flight ID, indicate mock mode so caller uses mock seat layout
  if (!cleanId.startsWith('off_')) {
    return {
      success: true,
      hasSeatMaps: false,
      isMock: true,
      seatMaps: [],
    };
  }

  try {
    const res = await fetch(`/api/flights/offers/${encodeURIComponent(cleanId)}/seat-maps`, {
      headers: { Accept: 'application/json' },
    });

    const data = await res.json();

    if (!res.ok || !data.success) {
      return {
        success: false,
        hasSeatMaps: false,
        seatMaps: [],
        error: data.error || `HTTP_${res.status}`,
        message: data.message || 'Unable to retrieve seat map from flight service.',
      };
    }

    return {
      success: true,
      hasSeatMaps: Boolean(data.hasSeatMaps && data.seatMaps?.length > 0),
      offerId: data.offerId || cleanId,
      seatMapOfferId: data.seatMapOfferId || data.offerId || cleanId,
      seatMaps: Array.isArray(data.seatMaps) ? data.seatMaps : [],
    };
  } catch (err) {
    return {
      success: false,
      hasSeatMaps: false,
      seatMaps: [],
      error: 'NETWORK_ERROR',
      message: 'Failed to retrieve seat map due to a network connection error.',
    };
  }
}

/**
 * Creates a Duffel test booking order.
 *
 * @param {Object} params { offerId, passengers, services }
 * @returns {Promise<{ success: boolean, order?: Object, error?: string, message?: string }>}
 */
export async function createFlightOrder({ offerId, passengers, services = [] }) {
  if (!offerId || typeof offerId !== 'string' || !offerId.trim()) {
    return {
      success: false,
      error: 'INVALID_OFFER_ID',
      message: 'A valid offer ID is required to create a booking.',
    };
  }

  const cleanOfferId = offerId.trim();

  // If this is a mock flight ID, return mock success for offline/test fallback
  if (!cleanOfferId.startsWith('off_')) {
    return {
      success: true,
      isMock: true,
      order: {
        id: `MOCK-${Date.now().toString(36).toUpperCase()}`,
        bookingReference: null,
      },
    };
  }

  try {
    const res = await fetch('/api/flights/orders', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        offerId: cleanOfferId,
        passengers,
        services: Array.isArray(services) ? services : [],
      }),
    });

    const data = await res.json();

    if (!res.ok || !data.success) {
      return {
        success: false,
        error: data.error || `HTTP_${res.status}`,
        message: data.message || 'Unable to create flight booking with airline service.',
      };
    }

    return {
      success: true,
      order: data.order,
    };
  } catch (err) {
    return {
      success: false,
      error: 'NETWORK_ERROR',
      message: 'Failed to connect to the booking service due to a network connection error.',
    };
  }
}

/**
 * Retrieves a Duffel order by its order ID.
 * Used for booking synchronization — retrieves the authoritative current order.
 *
 * @param {string} orderId Duffel order ID (e.g. "ord_0000Ak...")
 * @returns {Promise<{ success: boolean, order?: Object, error?: string, message?: string }>}
 */
export async function getFlightOrder(orderId) {
  if (!orderId || typeof orderId !== 'string' || !orderId.trim()) {
    return {
      success: false,
      error: 'INVALID_ORDER_ID',
      message: 'A valid order ID is required to retrieve the order.',
    };
  }

  const cleanId = orderId.trim();

  try {
    const res = await fetch(`/api/flights/orders/${encodeURIComponent(cleanId)}`, {
      headers: { Accept: 'application/json' },
    });

    const data = await res.json();

    if (!res.ok || !data.success) {
      return {
        success: false,
        error: data.error || `HTTP_${res.status}`,
        message: data.message || 'Unable to retrieve order from flight service.',
      };
    }

    return {
      success: true,
      order: data.order,
    };
  } catch (err) {
    return {
      success: false,
      error: 'NETWORK_ERROR',
      message: 'Failed to connect to the order service due to a network connection error.',
    };
  }
}

/**
 * Creates an unconfirmed cancellation quote for a Duffel flight order.
 * Calls POST /api/flights/orders/:orderId/cancellation-quote.
 *
 * @param {string} orderId Duffel order ID
 * @returns {Promise<{ success: boolean, quote?: Object, error?: string, message?: string }>}
 */
export async function createFlightCancellationQuote(orderId) {
  if (!orderId || typeof orderId !== 'string' || !orderId.trim()) {
    return {
      success: false,
      error: 'INVALID_ORDER_ID',
      message: 'A valid order ID is required to request a cancellation quote.',
    };
  }

  const cleanId = orderId.trim();

  try {
    const res = await fetch(`/api/flights/orders/${encodeURIComponent(cleanId)}/cancellation-quote`, {
      method: 'POST',
      headers: { Accept: 'application/json' },
    });

    const data = await res.json();

    if (!res.ok || !data.success) {
      return {
        success: false,
        error: data.error || `HTTP_${res.status}`,
        message: data.message || 'Unable to create cancellation quote from flight service.',
      };
    }

    return {
      success: true,
      quote: data.quote,
    };
  } catch (err) {
    return {
      success: false,
      error: 'NETWORK_ERROR',
      message: 'Failed to connect to the cancellation service due to a network connection error.',
    };
  }
}

/**
 * Confirms a cancellation quote to finalize order cancellation.
 * Calls POST /api/flights/cancellations/:cancellationId/confirm.
 *
 * @param {string} cancellationId Duffel cancellation quote ID
 * @returns {Promise<{ success: boolean, cancellation?: Object, error?: string, message?: string }>}
 */
export async function confirmFlightCancellation(cancellationId) {
  if (!cancellationId || typeof cancellationId !== 'string' || !cancellationId.trim()) {
    return {
      success: false,
      error: 'INVALID_CANCELLATION_ID',
      message: 'A valid cancellation ID is required to confirm cancellation.',
    };
  }

  const cleanId = cancellationId.trim();

  try {
    const res = await fetch(`/api/flights/cancellations/${encodeURIComponent(cleanId)}/confirm`, {
      method: 'POST',
      headers: { Accept: 'application/json' },
    });

    const data = await res.json();

    if (!res.ok || !data.success) {
      return {
        success: false,
        error: data.error || `HTTP_${res.status}`,
        message: data.message || 'Unable to confirm cancellation with flight service.',
      };
    }

    return {
      success: true,
      cancellation: data.cancellation,
    };
  } catch (err) {
    return {
      success: false,
      error: 'NETWORK_ERROR',
      message: 'Failed to connect to the cancellation confirmation service due to a network connection error.',
    };
  }
}

