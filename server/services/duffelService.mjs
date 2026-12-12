// Backend Duffel Service for FlyEasy.
// Communicates with the Duffel Flights API (v2) to search for flight offers.
//
// Security guarantees:
// - Access token is strictly read server-side and NEVER exposed in logs, responses, or client bundles.
// - Upstream errors are sanitized into safe, user-friendly messages.

export const DUFFEL_API_BASE = 'https://api.duffel.com';
export const DUFFEL_API_VERSION = 'v2';
export const REQUEST_TIMEOUT_MS = 30000;

export const CABIN_CLASS_MAP = {
  economy: 'economy',
  premium_economy: 'premium_economy',
  business: 'business',
  first: 'first',
  'first class': 'first',
};

/** Normalizes cabin class strings to valid Duffel values. */
export function normalizeCabinClass(cabin) {
  const normalized = String(cabin || '').trim().toLowerCase();
  return CABIN_CLASS_MAP[normalized] || 'economy';
}

/** Validates flight search input parameters. */
export function validateSearchParams({ origin, destination, departureDate, returnDate, passengers }) {
  if (!origin || typeof origin !== 'string' || origin.trim().length !== 3) {
    return { valid: false, error: 'INVALID_ORIGIN', message: 'Valid 3-letter IATA origin is required' };
  }
  if (!destination || typeof destination !== 'string' || destination.trim().length !== 3) {
    return { valid: false, error: 'INVALID_DESTINATION', message: 'Valid 3-letter IATA destination is required' };
  }
  if (origin.trim().toUpperCase() === destination.trim().toUpperCase()) {
    return { valid: false, error: 'SAME_ORIGIN_DESTINATION', message: 'Origin and destination cannot be identical' };
  }
  if (!departureDate || typeof departureDate !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(departureDate.trim())) {
    return { valid: false, error: 'INVALID_DEPARTURE_DATE', message: 'Valid departure date (YYYY-MM-DD) is required' };
  }
  if (returnDate && (typeof returnDate !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(returnDate.trim()) || returnDate.trim() < departureDate.trim())) {
    return { valid: false, error: 'INVALID_RETURN_DATE', message: 'Return date must be on or after departure date' };
  }
  const paxCount = parseInt(passengers, 10);
  if (isNaN(paxCount) || paxCount < 1 || paxCount > 9) {
    return { valid: false, error: 'INVALID_PASSENGERS', message: 'Passenger count must be between 1 and 9' };
  }
  return { valid: true };
}

/**
 * Searches for flight offers from Duffel.
 *
 * @param {Object} params Search criteria: { origin, destination, departureDate, returnDate, passengers, cabinClass }
 * @param {Object} options Configuration: { accessToken, fetchImpl }
 * @returns {Promise<{ success: boolean, offers?: Array, error?: string, message?: string }>}
 */
export async function searchDuffelFlights(
  { origin, destination, departureDate, returnDate, passengers = 1, cabinClass = 'economy' },
  { accessToken, fetchImpl = globalThis.fetch } = {}
) {
  if (!accessToken || typeof accessToken !== 'string' || accessToken.trim().length < 5) {
    return {
      success: false,
      error: 'NO_ACCESS_TOKEN',
      message: 'Duffel API access token is not configured on the server',
    };
  }

  const validation = validateSearchParams({ origin, destination, departureDate, returnDate, passengers });
  if (!validation.valid) {
    return { success: false, error: validation.error, message: validation.message };
  }

  const paxCount = Math.max(1, Math.min(9, parseInt(passengers, 10) || 1));
  const paxArray = Array.from({ length: paxCount }, () => ({ type: 'adult' }));
  const dflCabin = normalizeCabinClass(cabinClass);

  const cleanReturnDate =
    returnDate && typeof returnDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(returnDate.trim())
      ? returnDate.trim()
      : null;

  const slices = [
    {
      origin: origin.trim().toUpperCase(),
      destination: destination.trim().toUpperCase(),
      departure_date: departureDate.trim(),
    },
  ];

  if (cleanReturnDate) {
    slices.push({
      origin: destination.trim().toUpperCase(),
      destination: origin.trim().toUpperCase(),
      departure_date: cleanReturnDate,
    });
  }

  const payload = {
    data: {
      slices,
      passengers: paxArray,
      cabin_class: dflCabin,
    },
  };

  const url = `${DUFFEL_API_BASE}/air/offer_requests?return_offers=true`;

  try {
    const response = await fetchImpl(url, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken.trim()}`,
        'Duffel-Version': DUFFEL_API_VERSION,
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });

    if (!response.ok) {
      console.warn(`[Duffel API] Request returned HTTP status ${response.status}`);
      let upstreamErr = '';
      try {
        const errJson = await response.json();
        upstreamErr = errJson?.errors?.[0]?.message || errJson?.errors?.[0]?.title || '';
      } catch {
        // Body was not JSON
      }

      if (response.status === 401 || response.status === 403) {
        return {
          success: false,
          error: 'AUTH_FAILED',
          message: 'Duffel authentication failed. Please verify the server access token.',
        };
      }

      if (response.status === 429) {
        return {
          success: false,
          error: 'RATE_LIMITED',
          message: 'Too many search requests. Please wait a moment and try again.',
        };
      }

      return {
        success: false,
        error: `DUFFEL_ERROR_${response.status}`,
        message: upstreamErr || 'Duffel flight service was unable to process the search request.',
      };
    }

    const json = await response.json();
    const offers = Array.isArray(json?.data?.offers) ? json.data.offers : [];

    return {
      success: true,
      offerRequestId: json?.data?.id || null,
      offers,
    };
  } catch (err) {
    if (err.name === 'TimeoutError' || err.name === 'AbortError') {
      return {
        success: false,
        error: 'TIMEOUT',
        message: 'Flight search timed out. Please try again.',
      };
    }
    console.error('[Duffel Service Error]', err?.message || err);
    return {
      success: false,
      error: 'NETWORK_ERROR',
      message: 'Failed to communicate with Duffel flight service.',
    };
  }
}

/**
 * Retrieves a single flight offer from Duffel by offer_id.
 * Used to verify the current offer pricing and availability before continuing to booking.
 *
 * @param {string} offerId Real Duffel offer ID (e.g. "off_0000Ak...")
 * @param {Object} options Configuration: { accessToken, fetchImpl }
 * @returns {Promise<{ success: boolean, offer?: Object, error?: string, message?: string }>}
 */
export async function getDuffelOffer(
  offerId,
  { accessToken, fetchImpl = globalThis.fetch } = {}
) {
  if (!accessToken || typeof accessToken !== 'string' || accessToken.trim().length < 5) {
    return {
      success: false,
      error: 'NO_ACCESS_TOKEN',
      message: 'Duffel API access token is not configured on the server',
    };
  }

  if (!offerId || typeof offerId !== 'string' || offerId.trim().length === 0) {
    return {
      success: false,
      error: 'INVALID_OFFER_ID',
      message: 'A valid Duffel offer ID is required',
    };
  }

  const cleanOfferId = offerId.trim();
  const url = `${DUFFEL_API_BASE}/air/offers/${encodeURIComponent(cleanOfferId)}`;

  try {
    const response = await fetchImpl(url, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${accessToken.trim()}`,
        'Duffel-Version': DUFFEL_API_VERSION,
        Accept: 'application/json',
      },
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });

    if (!response.ok) {
      console.warn(`[Duffel API] Get offer returned HTTP status ${response.status}`);
      let upstreamErr = '';
      try {
        const errJson = await response.json();
        upstreamErr = errJson?.errors?.[0]?.message || errJson?.errors?.[0]?.title || '';
      } catch {
        // Body was not JSON
      }

      if (response.status === 404 || response.status === 410) {
        return {
          success: false,
          error: 'OFFER_EXPIRED',
          message: 'This flight offer has expired or is no longer available. Please search again for current fares.',
        };
      }

      if (response.status === 401 || response.status === 403) {
        return {
          success: false,
          error: 'AUTH_FAILED',
          message: 'Duffel authentication failed. Please verify the server access token.',
        };
      }

      if (response.status === 429) {
        return {
          success: false,
          error: 'RATE_LIMITED',
          message: 'Too many requests. Please wait a moment and try again.',
        };
      }

      return {
        success: false,
        error: `DUFFEL_ERROR_${response.status}`,
        message: upstreamErr || 'Duffel flight service was unable to retrieve the offer.',
      };
    }

    const json = await response.json();
    const offer = json?.data;

    if (!offer || typeof offer !== 'object' || !offer.id) {
      return {
        success: false,
        error: 'INVALID_OFFER_DATA',
        message: 'Invalid offer response received from flight service.',
      };
    }

    return {
      success: true,
      offer,
    };
  } catch (err) {
    if (err.name === 'TimeoutError' || err.name === 'AbortError') {
      return {
        success: false,
        error: 'TIMEOUT',
        message: 'Offer verification timed out. Please try again.',
      };
    }
    console.error('[Duffel Service Error - getOffer]', err?.message || err);
    return {
      success: false,
      error: 'NETWORK_ERROR',
      message: 'Failed to communicate with Duffel flight service.',
    };
  }
}

/**
 * Retrieves seat maps for a given Duffel offer_id.
 *
 * @param {string} offerId Real Duffel offer ID (e.g. "off_0000Ak...")
 * @param {Object} options Configuration: { accessToken, fetchImpl }
 * @returns {Promise<{ success: boolean, seatMaps?: Array, error?: string, message?: string }>}
 */
export async function getDuffelSeatMaps(
  offerId,
  { accessToken, fetchImpl = globalThis.fetch } = {}
) {
  if (!accessToken || typeof accessToken !== 'string' || accessToken.trim().length < 5) {
    return {
      success: false,
      error: 'NO_ACCESS_TOKEN',
      message: 'Duffel API access token is not configured on the server',
    };
  }

  if (!offerId || typeof offerId !== 'string' || offerId.trim().length === 0) {
    return {
      success: false,
      error: 'INVALID_OFFER_ID',
      message: 'A valid Duffel offer ID is required to retrieve seat maps',
    };
  }

  const cleanOfferId = offerId.trim();
  const url = `${DUFFEL_API_BASE}/air/seat_maps?offer_id=${encodeURIComponent(cleanOfferId)}`;

  try {
    const response = await fetchImpl(url, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${accessToken.trim()}`,
        'Duffel-Version': DUFFEL_API_VERSION,
        Accept: 'application/json',
      },
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });

    if (!response.ok) {
      console.warn(`[Duffel API] Get seat maps returned HTTP status ${response.status}`);
      let upstreamErr = '';
      let upstreamCode = '';
      try {
        const errJson = await response.json();
        upstreamErr = errJson?.errors?.[0]?.message || errJson?.errors?.[0]?.title || '';
        upstreamCode = errJson?.errors?.[0]?.code || '';
      } catch {
        // Body was not JSON
      }

      console.info(`[Duffel SeatMap] status=${response.status} code=${upstreamCode} msg=${upstreamErr}`);

      // Duffel returns 422 when an airline does not support advance seat maps for
      // a given flight.  The exact error code/message varies across airlines and API
      // versions, so we treat *every* 422 on the seat-map endpoint as a legitimate
      // "seat map not available" response.  The UI will show a clean unavailable
      // state and let the user continue without selecting a seat.
      if (response.status === 422) {
        return {
          success: true,
          seatMaps: [],
          hasSeatMaps: false,
        };
      }

      if (response.status === 404 || response.status === 410) {
        return {
          success: false,
          error: 'OFFER_EXPIRED',
          message: 'The flight offer has expired. Please search again to view available seats.',
        };
      }

      if (response.status === 401 || response.status === 403) {
        return {
          success: false,
          error: 'AUTH_FAILED',
          message: 'Duffel authentication failed. Please verify the server access token.',
        };
      }

      if (response.status === 429) {
        return {
          success: false,
          error: 'RATE_LIMITED',
          message: 'Too many requests. Please wait a moment and try again.',
        };
      }

      return {
        success: false,
        error: `DUFFEL_ERROR_${response.status}`,
        message: upstreamErr || 'Unable to retrieve seat map from flight service.',
      };
    }

    const json = await response.json();
    const seatMaps = Array.isArray(json?.data) ? json.data : [];

    return {
      success: true,
      seatMaps,
    };
  } catch (err) {
    if (err.name === 'TimeoutError' || err.name === 'AbortError') {
      return {
        success: false,
        error: 'TIMEOUT',
        message: 'Seat map retrieval timed out. Please try again.',
      };
    }
    console.error('[Duffel Service Error - getSeatMaps]', err?.message || err);
    return {
      success: false,
      error: 'NETWORK_ERROR',
      message: 'Failed to communicate with Duffel flight service for seat maps.',
    };
  }
}

/** Formats a phone string into an E.164 compliant phone number (e.g. +919876543210). */
export function formatE164Phone(phoneStr) {
  if (!phoneStr) return '+919876543210';
  const trimmed = String(phoneStr).trim();
  const digits = trimmed.replace(/\D/g, '');
  if (trimmed.startsWith('+')) {
    return `+${digits}`;
  }
  if (digits.length === 10) {
    return `+91${digits}`;
  }
  return `+${digits}`;
}

/** Splits a full name into given_name and family_name. */
export function splitPassengerName(fullName = '') {
  const parts = String(fullName || '').trim().split(/\s+/).filter(Boolean);
  const given_name = parts[0] || 'Passenger';
  const family_name = parts.slice(1).join(' ') || given_name;
  return { given_name, family_name };
}

/**
 * Creates a test booking order in Duffel using the verified offer and selected seat services.
 *
 * @param {Object} params Order input: { offerId, passengers, services }
 * @param {Object} options Configuration: { accessToken, fetchImpl }
 * @returns {Promise<{ success: boolean, order?: Object, error?: string, message?: string }>}
 */
export async function createDuffelOrder(
  { offerId, passengers = [], services = [] },
  { accessToken, fetchImpl = globalThis.fetch } = {}
) {
  if (!accessToken || typeof accessToken !== 'string' || accessToken.trim().length < 5) {
    return {
      success: false,
      error: 'NO_ACCESS_TOKEN',
      message: 'Duffel API access token is not configured on the server',
    };
  }

  if (!offerId || typeof offerId !== 'string' || offerId.trim().length === 0) {
    return {
      success: false,
      error: 'INVALID_OFFER_ID',
      message: 'A valid Duffel offer ID is required to create a booking',
    };
  }

  if (!Array.isArray(passengers) || passengers.length === 0) {
    return {
      success: false,
      error: 'INVALID_PASSENGERS',
      message: 'At least one passenger is required to create a booking',
    };
  }

  // 1. Verify the live offer from Duffel
  const cleanOfferId = offerId.trim();
  const offerRes = await getDuffelOffer(cleanOfferId, { accessToken, fetchImpl });
  if (!offerRes.success || !offerRes.offer) {
    return {
      success: false,
      error: offerRes.error || 'OFFER_UNAVAILABLE',
      message: offerRes.message || 'The selected flight offer has expired or is no longer available.',
    };
  }

  const liveOffer = offerRes.offer;
  const dflPassengers = Array.isArray(liveOffer.passengers) ? liveOffer.passengers : [];

  if (passengers.length !== dflPassengers.length) {
    return {
      success: false,
      error: 'PASSENGER_COUNT_MISMATCH',
      message: `The flight offer expects ${dflPassengers.length} passenger(s), but received ${passengers.length}.`,
    };
  }

  // 2. Map passengers cleanly to Duffel passenger IDs with strict validation
  const mappedPassengers = [];
  for (let i = 0; i < passengers.length; i++) {
    const p = passengers[i];
    if (!p || typeof p !== 'object') {
      return {
        success: false,
        error: 'INVALID_PASSENGER_DATA',
        message: `Passenger details are missing for passenger ${i + 1}.`,
      };
    }

    const dflPax = dflPassengers[i];
    if (!dflPax || !dflPax.id) {
      return {
        success: false,
        error: 'PASSENGER_MAPPING_ERROR',
        message: `Unable to map passenger ${i + 1} to flight offer passenger reference.`,
      };
    }

    const rawName = String(p.fullName || p.name || '').trim();
    let given_name = String(p.given_name || '').trim();
    let family_name = String(p.family_name || '').trim();

    if (!given_name && !family_name) {
      if (!rawName) {
        return {
          success: false,
          error: 'INVALID_PASSENGER_DATA',
          message: `Full name is required for passenger ${i + 1}.`,
        };
      }
      const split = splitPassengerName(rawName);
      given_name = split.given_name;
      family_name = split.family_name;
    }

    if (!given_name) {
      return {
        success: false,
        error: 'INVALID_PASSENGER_DATA',
        message: `First name is required for passenger ${i + 1}.`,
      };
    }
    if (!family_name) {
      return {
        success: false,
        error: 'INVALID_PASSENGER_DATA',
        message: `Last name is required for passenger ${i + 1}.`,
      };
    }

    // Email validation
    const email = String(p.email || p.passengerEmail || '').trim();
    if (!email) {
      return {
        success: false,
        error: 'INVALID_PASSENGER_DATA',
        message: `Email is required for passenger ${i + 1}.`,
      };
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return {
        success: false,
        error: 'INVALID_PASSENGER_DATA',
        message: `Please provide a valid email address for passenger ${i + 1}.`,
      };
    }

    // Phone validation
    const rawPhone = String(p.phone || p.passengerPhone || '').trim();
    if (!rawPhone) {
      return {
        success: false,
        error: 'INVALID_PASSENGER_DATA',
        message: `Phone number is required for passenger ${i + 1}.`,
      };
    }
    const phoneDigits = rawPhone.replace(/\D/g, '');
    if (phoneDigits.length < 10) {
      return {
        success: false,
        error: 'INVALID_PASSENGER_DATA',
        message: `Phone number must have at least 10 digits for passenger ${i + 1}.`,
      };
    }
    const phone = formatE164Phone(rawPhone);

    // Age / Date of Birth validation
    let born_on = '';
    if (p.born_on && /^\d{4}-\d{2}-\d{2}$/.test(String(p.born_on).trim())) {
      born_on = String(p.born_on).trim();
    } else {
      const rawAge = p.age !== undefined && p.age !== null && String(p.age).trim() !== ''
        ? p.age
        : p.passengerAge;
      const ageNum = parseInt(rawAge, 10);
      if (isNaN(ageNum) || ageNum < 1 || ageNum > 120) {
        return {
          success: false,
          error: 'INVALID_PASSENGER_DATA',
          message: `Please enter a valid age (1–120) for passenger ${i + 1}.`,
        };
      }
      const birthYear = new Date().getFullYear() - ageNum;
      born_on = `${birthYear}-06-15`;
    }

    const genderStr = String(p.gender || '').toLowerCase();
    const gender = genderStr.startsWith('f') ? 'f' : 'm';

    let title = p.title ? String(p.title).toLowerCase() : (gender === 'f' ? 'ms' : 'mr');
    if (!['mr', 'ms', 'mrs', 'dr'].includes(title)) {
      title = gender === 'f' ? 'ms' : 'mr';
    }

    mappedPassengers.push({
      id: dflPax.id,
      given_name,
      family_name,
      gender,
      title,
      born_on,
      email,
      phone_number: phone,
    });
  }

  // 3. Process selected seat services if any
  let servicesTotal = 0;
  const formattedServices = [];
  const serviceIds = Array.isArray(services) ? services.filter(Boolean) : [];

  if (serviceIds.length > 0) {
    const seatMapRes = await getDuffelSeatMaps(cleanOfferId, { accessToken, fetchImpl });
    const seatMaps = seatMapRes.success && Array.isArray(seatMapRes.seatMaps) ? seatMapRes.seatMaps : [];

    // Map each service ID to its verified price
    const knownServices = new Map();
    for (const sm of seatMaps) {
      for (const cabin of sm.cabins || []) {
        for (const row of cabin.rows || []) {
          for (const section of row.sections || []) {
            for (const el of section.elements || []) {
              for (const s of el.available_services || []) {
                if (s && s.id) {
                  knownServices.set(s.id, parseFloat(s.total_amount) || 0);
                }
              }
            }
          }
        }
      }
    }

    for (const sId of serviceIds) {
      if (!knownServices.has(sId)) {
        return {
          success: false,
          error: 'INVALID_SERVICE_ID',
          message: 'One or more selected seat services are no longer available for this flight.',
        };
      }
      servicesTotal += knownServices.get(sId);
      formattedServices.push({ id: sId, quantity: 1 });
    }
  }

  // 4. Calculate total amount for test mode payment
  const baseOfferAmount = parseFloat(liveOffer.total_amount) || 0;
  const verifiedTotal = (baseOfferAmount + servicesTotal).toFixed(2);

  // 5. Construct Duffel order payload
  const orderPayload = {
    data: {
      type: 'instant',
      selected_offers: [cleanOfferId],
      passengers: mappedPassengers,
      ...(formattedServices.length > 0 ? { services: formattedServices } : {}),
      payments: [
        {
          type: 'balance',
          currency: liveOffer.total_currency,
          amount: verifiedTotal,
        },
      ],
    },
  };

  const url = `${DUFFEL_API_BASE}/air/orders`;

  try {
    const response = await fetchImpl(url, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken.trim()}`,
        'Duffel-Version': DUFFEL_API_VERSION,
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(orderPayload),
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });

    if (!response.ok) {
      console.warn(`[Duffel API] Create order returned HTTP status ${response.status}`);
      let upstreamErr = '';
      try {
        const errJson = await response.json();
        upstreamErr = errJson?.errors?.[0]?.message || errJson?.errors?.[0]?.title || '';
      } catch {
        // Body was not JSON
      }

      if (response.status === 404 || response.status === 410) {
        return {
          success: false,
          error: 'OFFER_EXPIRED',
          message: 'The flight offer has expired. Please search again for current fares.',
        };
      }

      if (response.status === 401 || response.status === 403) {
        return {
          success: false,
          error: 'AUTH_FAILED',
          message: 'Duffel authentication failed. Please verify the server access token.',
        };
      }

      if (response.status === 429) {
        return {
          success: false,
          error: 'RATE_LIMITED',
          message: 'Too many requests. Please wait a moment and try again.',
        };
      }

      return {
        success: false,
        error: `DUFFEL_ORDER_ERROR_${response.status}`,
        message: upstreamErr || 'Unable to create test booking order with flight service.',
      };
    }

    const json = await response.json();
    const order = json?.data;

    if (!order || typeof order !== 'object' || !order.id) {
      return {
        success: false,
        error: 'INVALID_ORDER_RESPONSE',
        message: 'Invalid order response received from flight service.',
      };
    }

    return {
      success: true,
      order,
    };
  } catch (err) {
    if (err.name === 'TimeoutError' || err.name === 'AbortError') {
      return {
        success: false,
        error: 'TIMEOUT',
        message: 'Order creation timed out. Please try again.',
      };
    }
    console.error('[Duffel Service Error - createOrder]', err?.message || err);
    return {
      success: false,
      error: 'NETWORK_ERROR',
      message: 'Failed to communicate with Duffel flight service for order creation.',
    };
  }
}

/**
 * Retrieves an existing Duffel order by order ID.
 * Used for booking synchronization — fetches the authoritative current order state.
 *
 * @param {string} orderId Duffel order ID (e.g. "ord_0000Ak...")
 * @param {Object} options Configuration: { accessToken, fetchImpl }
 * @returns {Promise<{ success: boolean, order?: Object, error?: string, message?: string }>}
 */
export async function getDuffelOrder(
  orderId,
  { accessToken, fetchImpl = globalThis.fetch } = {}
) {
  if (!accessToken || typeof accessToken !== 'string' || accessToken.trim().length < 5) {
    return {
      success: false,
      error: 'NO_ACCESS_TOKEN',
      message: 'Duffel API access token is not configured on the server',
    };
  }

  if (!orderId || typeof orderId !== 'string' || orderId.trim().length === 0) {
    return {
      success: false,
      error: 'INVALID_ORDER_ID',
      message: 'A valid Duffel order ID is required to retrieve the order',
    };
  }

  const cleanOrderId = orderId.trim();
  const url = `${DUFFEL_API_BASE}/air/orders/${encodeURIComponent(cleanOrderId)}`;

  try {
    const response = await fetchImpl(url, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${accessToken.trim()}`,
        'Duffel-Version': DUFFEL_API_VERSION,
        Accept: 'application/json',
      },
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });

    if (!response.ok) {
      console.warn(`[Duffel API] Get order returned HTTP status ${response.status}`);
      let upstreamErr = '';
      try {
        const errJson = await response.json();
        upstreamErr = errJson?.errors?.[0]?.message || errJson?.errors?.[0]?.title || '';
      } catch {
        // Body was not JSON
      }

      if (response.status === 404 || response.status === 410) {
        return {
          success: false,
          error: 'ORDER_NOT_FOUND',
          message: 'The order was not found or is no longer available.',
        };
      }

      if (response.status === 401 || response.status === 403) {
        return {
          success: false,
          error: 'AUTH_FAILED',
          message: 'Duffel authentication failed. Please verify the server access token.',
        };
      }

      if (response.status === 429) {
        return {
          success: false,
          error: 'RATE_LIMITED',
          message: 'Too many requests. Please wait a moment and try again.',
        };
      }

      return {
        success: false,
        error: `DUFFEL_ERROR_${response.status}`,
        message: upstreamErr || 'Unable to retrieve order from flight service.',
      };
    }

    const json = await response.json();
    const order = json?.data;

    if (!order || typeof order !== 'object' || !order.id) {
      return {
        success: false,
        error: 'INVALID_ORDER_RESPONSE',
        message: 'Invalid order response received from flight service.',
      };
    }

    return {
      success: true,
      order,
    };
  } catch (err) {
    if (err.name === 'TimeoutError' || err.name === 'AbortError') {
      return {
        success: false,
        error: 'TIMEOUT',
        message: 'Order retrieval timed out. Please try again.',
      };
    }
    console.error('[Duffel Service Error - getOrder]', err?.message || err);
    return {
      success: false,
      error: 'NETWORK_ERROR',
      message: 'Failed to communicate with Duffel flight service for order retrieval.',
    };
  }
}

/**
 * Creates a cancellation quote for a Duffel order.
 * Calls POST /air/order_cancellations with { data: { order_id } }.
 * This is Step 1 of cancellation — it does NOT confirm or cancel the order.
 *
 * @param {string} orderId Duffel order ID
 * @param {Object} options Configuration: { accessToken, fetchImpl }
 * @returns {Promise<{ success: boolean, quote?: Object, error?: string, message?: string }>}
 */
export async function createDuffelCancellationQuote(
  orderId,
  { accessToken, fetchImpl = globalThis.fetch } = {}
) {
  if (!accessToken || typeof accessToken !== 'string' || accessToken.trim().length < 5) {
    return {
      success: false,
      error: 'NO_ACCESS_TOKEN',
      message: 'Duffel API access token is not configured on the server',
    };
  }

  if (!orderId || typeof orderId !== 'string' || orderId.trim().length === 0) {
    return {
      success: false,
      error: 'INVALID_ORDER_ID',
      message: 'A valid Duffel order ID is required to create a cancellation quote',
    };
  }

  const cleanOrderId = orderId.trim();
  const url = `${DUFFEL_API_BASE}/air/order_cancellations`;

  try {
    const response = await fetchImpl(url, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken.trim()}`,
        'Duffel-Version': DUFFEL_API_VERSION,
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        data: {
          order_id: cleanOrderId,
        },
      }),
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });

    if (!response.ok) {
      console.warn(`[Duffel API] Create cancellation quote returned HTTP status ${response.status}`);
      let upstreamErr = '';
      try {
        const errJson = await response.json();
        upstreamErr = errJson?.errors?.[0]?.message || errJson?.errors?.[0]?.title || '';
      } catch {
        // Body was not JSON
      }

      if (response.status === 404 || response.status === 410) {
        return {
          success: false,
          error: 'ORDER_NOT_FOUND',
          message: 'The order was not found or is no longer available for cancellation.',
        };
      }

      if (response.status === 401 || response.status === 403) {
        return {
          success: false,
          error: 'AUTH_FAILED',
          message: 'Duffel authentication failed. Please verify the server access token.',
        };
      }

      if (response.status === 429) {
        return {
          success: false,
          error: 'RATE_LIMITED',
          message: 'Too many requests. Please wait a moment and try again.',
        };
      }

      if (response.status === 422 || response.status === 400) {
        return {
          success: false,
          error: 'ORDER_NOT_CANCELLABLE',
          message: upstreamErr || 'This order cannot be cancelled through the API.',
        };
      }

      return {
        success: false,
        error: `DUFFEL_ERROR_${response.status}`,
        message: upstreamErr || 'Unable to create cancellation quote from flight service.',
      };
    }

    const json = await response.json();
    const quote = json?.data;

    if (!quote || typeof quote !== 'object' || !quote.id) {
      return {
        success: false,
        error: 'INVALID_CANCELLATION_RESPONSE',
        message: 'Invalid cancellation quote response received from flight service.',
      };
    }

    return {
      success: true,
      quote,
    };
  } catch (err) {
    if (err.name === 'TimeoutError' || err.name === 'AbortError') {
      return {
        success: false,
        error: 'TIMEOUT',
        message: 'Cancellation quote request timed out. Please try again.',
      };
    }
    console.error('[Duffel Service Error - createCancellationQuote]', err?.message || err);
    return {
      success: false,
      error: 'NETWORK_ERROR',
      message: 'Failed to communicate with Duffel flight service for cancellation quote.',
    };
  }
}

/**
 * Confirms an unconfirmed cancellation quote for a Duffel order.
 * Calls POST /air/order_cancellations/{cancellation_id}/actions/confirm.
 * This is Step 2 of cancellation — this actually cancels the order with the airline.
 *
 * @param {string} cancellationId Duffel cancellation quote ID (e.g. "ore_0000Ak...")
 * @param {Object} options Configuration: { accessToken, fetchImpl }
 * @returns {Promise<{ success: boolean, cancellation?: Object, error?: string, message?: string }>}
 */
export async function confirmDuffelCancellation(
  cancellationId,
  { accessToken, fetchImpl = globalThis.fetch } = {}
) {
  if (!accessToken || typeof accessToken !== 'string' || accessToken.trim().length < 5) {
    return {
      success: false,
      error: 'NO_ACCESS_TOKEN',
      message: 'Duffel API access token is not configured on the server',
    };
  }

  if (!cancellationId || typeof cancellationId !== 'string' || cancellationId.trim().length === 0) {
    return {
      success: false,
      error: 'INVALID_CANCELLATION_ID',
      message: 'A valid cancellation ID is required to confirm cancellation',
    };
  }

  const cleanCancellationId = cancellationId.trim();
  const url = `${DUFFEL_API_BASE}/air/order_cancellations/${encodeURIComponent(cleanCancellationId)}/actions/confirm`;

  try {
    const response = await fetchImpl(url, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken.trim()}`,
        'Duffel-Version': DUFFEL_API_VERSION,
        Accept: 'application/json',
      },
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });

    if (!response.ok) {
      console.warn(`[Duffel API] Confirm cancellation returned HTTP status ${response.status}`);
      let upstreamErr = '';
      try {
        const errJson = await response.json();
        upstreamErr = errJson?.errors?.[0]?.message || errJson?.errors?.[0]?.title || '';
      } catch {
        // Body was not JSON
      }

      if (response.status === 404 || response.status === 410) {
        return {
          success: false,
          error: 'CANCELLATION_NOT_FOUND',
          message: 'The cancellation quote was not found or has expired.',
        };
      }

      if (response.status === 401 || response.status === 403) {
        return {
          success: false,
          error: 'AUTH_FAILED',
          message: 'Duffel authentication failed. Please verify the server access token.',
        };
      }

      if (response.status === 429) {
        return {
          success: false,
          error: 'RATE_LIMITED',
          message: 'Too many requests. Please wait a moment and try again.',
        };
      }

      if (response.status === 422 || response.status === 400) {
        return {
          success: false,
          error: 'CONFIRMATION_FAILED',
          message: upstreamErr || 'Unable to confirm cancellation. The quote may have expired.',
        };
      }

      return {
        success: false,
        error: `DUFFEL_ERROR_${response.status}`,
        message: upstreamErr || 'Unable to confirm cancellation with flight service.',
      };
    }

    const json = await response.json();
    const cancellation = json?.data;

    if (!cancellation || typeof cancellation !== 'object' || !cancellation.id) {
      return {
        success: false,
        error: 'INVALID_CANCELLATION_RESPONSE',
        message: 'Invalid response received from flight service after cancellation confirmation.',
      };
    }

    return {
      success: true,
      cancellation,
    };
  } catch (err) {
    if (err.name === 'TimeoutError' || err.name === 'AbortError') {
      return {
        success: false,
        error: 'TIMEOUT',
        message: 'Cancellation confirmation request timed out. Please try again.',
      };
    }
    console.error('[Duffel Service Error - confirmCancellation]', err?.message || err);
    return {
      success: false,
      error: 'NETWORK_ERROR',
      message: 'Failed to communicate with Duffel flight service for cancellation confirmation.',
    };
  }
}


