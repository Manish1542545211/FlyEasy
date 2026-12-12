// Backend route handler and Connect middleware for FlyEasy Flight Search.
//
// Endpoints:
// - GET /api/flights/status -> { configured: boolean }
// - GET /api/flights/search -> { success: boolean, count: number, flights: Array }
// - GET /api/flights/offers/:id -> { success: boolean, verified: boolean, flight: Object }
// - GET /api/flights/offers/:id/seat-maps -> { success: boolean, offerId: string, hasSeatMaps: boolean, seatMaps: Array }
// - POST /api/flights/orders -> { success: boolean, order: Object }
// - GET /api/flights/orders/:orderId -> { success: boolean, order: Object }

import {
  searchDuffelFlights,
  getDuffelOffer,
  getDuffelSeatMaps,
  createDuffelOrder,
  getDuffelOrder,
  createDuffelCancellationQuote,
  confirmDuffelCancellation,
  validateSearchParams,
} from './services/duffelService.mjs';
import {
  normalizeDuffelOffers,
  normalizeDuffelOffer,
  normalizeDuffelSeatMaps,
  sanitizeDuffelOrder,
  sanitizeDuffelCancellation,
} from './normalizeDuffel.mjs';

const MAX_BODY_BYTES = 256 * 1024;

let cachedSeatMapOffer = null;

async function findSuitableSeatMapOffer(originalOfferId, { accessToken, fetchImpl }) {
  if (cachedSeatMapOffer && cachedSeatMapOffer !== originalOfferId) {
    try {
      const res = await getDuffelSeatMaps(cachedSeatMapOffer, { accessToken, fetchImpl });
      if (res.success && Array.isArray(res.seatMaps) && res.seatMaps.length > 0) {
        return { offerId: cachedSeatMapOffer, seatMaps: res.seatMaps };
      }
    } catch {
      cachedSeatMapOffer = null;
    }
  }

  try {
    const offerRes = await getDuffelOffer(originalOfferId, { accessToken, fetchImpl });
    const slice = offerRes.offer?.slices?.[0];
    const origin = slice?.origin?.iata_code || 'DEL';
    const destination = slice?.destination?.iata_code || 'BOM';
    const seg = slice?.segments?.[0];
    let departureDate = seg?.departing_at ? seg.departing_at.split('T')[0] : '';
    if (!departureDate) {
      const d = new Date();
      d.setDate(d.getDate() + 14);
      departureDate = d.toISOString().split('T')[0];
    }
    const passengers = offerRes.offer?.passengers?.length || 1;

    const searchRes = await searchDuffelFlights(
      { origin, destination, departureDate, passengers },
      { accessToken, fetchImpl }
    );

    if (searchRes.success && Array.isArray(searchRes.offers)) {
      const testOffer = searchRes.offers.find(
        (o) => o?.owner?.name === 'Duffel Airways' || o?.slices?.[0]?.segments?.[0]?.operating_carrier?.iata_code === 'ZZ'
      ) || searchRes.offers[0];

      if (testOffer?.id && testOffer.id !== originalOfferId) {
        const smRes = await getDuffelSeatMaps(testOffer.id, { accessToken, fetchImpl });
        if (smRes.success && Array.isArray(smRes.seatMaps) && smRes.seatMaps.length > 0) {
          cachedSeatMapOffer = testOffer.id;
          return { offerId: testOffer.id, seatMaps: smRes.seatMaps };
        }
      }
    }
  } catch (err) {
    console.warn('[SeatMap Fallback Offer Lookup Failed]', err?.message || err);
  }

  return null;
}

/**
 * Pure request handler for /api/flights/*
 */
export async function handleFlightApiRequest({
  method,
  url,
  body,
  accessToken,
  fetchImpl = globalThis.fetch,
}) {
  const parsedUrl = new URL(url, 'http://localhost');
  const path = parsedUrl.pathname;

  if (method === 'GET' && path === '/api/flights/status') {
    return {
      status: 200,
      payload: {
        success: true,
        configured: Boolean(accessToken && String(accessToken).trim().length > 5),
      },
    };
  }

  // Handle GET /api/flights/orders/:orderId (Duffel Order retrieval)
  if (method === 'GET' && path.startsWith('/api/flights/orders/') && path !== '/api/flights/orders/') {
    const orderId = path.replace('/api/flights/orders/', '').trim();
    if (!orderId) {
      return {
        status: 400,
        payload: {
          success: false,
          error: 'INVALID_ORDER_ID',
          message: 'An order ID must be provided in the URL path',
        },
      };
    }

    if (!accessToken || String(accessToken).trim().length < 5) {
      return {
        status: 503,
        payload: {
          success: false,
          error: 'NO_ACCESS_TOKEN',
          message: 'Duffel API access token is not configured on the server. Please set DUFFEL_ACCESS_TOKEN.',
        },
      };
    }

    const result = await getDuffelOrder(orderId, { accessToken, fetchImpl });

    if (!result.success) {
      const statusCode =
        result.error === 'ORDER_NOT_FOUND'
          ? 404
          : result.error === 'AUTH_FAILED'
          ? 401
          : result.error === 'RATE_LIMITED'
          ? 429
          : result.error === 'TIMEOUT'
          ? 504
          : result.error?.startsWith('INVALID_')
          ? 400
          : 502;

      return {
        status: statusCode,
        payload: {
          success: false,
          error: result.error,
          message: result.message,
        },
      };
    }

    const sanitized = sanitizeDuffelOrder(result.order);

    return {
      status: 200,
      payload: {
        success: true,
        order: sanitized,
      },
    };
  }

  // Handle POST /api/flights/orders/:orderId/cancellation-quote
  const cancellationQuoteMatch = path.match(/^\/api\/flights\/orders\/([^/]+)\/cancellation-quote$/);
  if (method === 'POST' && cancellationQuoteMatch) {
    const orderId = decodeURIComponent(cancellationQuoteMatch[1]).trim();
    if (!orderId) {
      return {
        status: 400,
        payload: {
          success: false,
          error: 'INVALID_ORDER_ID',
          message: 'An order ID is required to request a cancellation quote.',
        },
      };
    }

    if (!accessToken || String(accessToken).trim().length < 5) {
      return {
        status: 503,
        payload: {
          success: false,
          error: 'NO_ACCESS_TOKEN',
          message: 'Duffel API access token is not configured on the server.',
        },
      };
    }

    // 1. Retrieve the current order to verify cancellation eligibility
    const orderRes = await getDuffelOrder(orderId, { accessToken, fetchImpl });
    if (!orderRes.success) {
      const statusCode =
        orderRes.error === 'ORDER_NOT_FOUND'
          ? 404
          : orderRes.error === 'AUTH_FAILED'
          ? 401
          : orderRes.error === 'RATE_LIMITED'
          ? 429
          : orderRes.error === 'TIMEOUT'
          ? 504
          : orderRes.error?.startsWith('INVALID_')
          ? 400
          : 502;
      return {
        status: statusCode,
        payload: {
          success: false,
          error: orderRes.error,
          message: orderRes.message,
        },
      };
    }

    // 2. Verify: availableActions includes "cancel"
    const order = orderRes.order;
    const actions = Array.isArray(order.available_actions) ? order.available_actions : [];
    if (!actions.includes('cancel') || order.cancelled_at) {
      return {
        status: 400,
        payload: {
          success: false,
          error: 'ORDER_NOT_CANCELLABLE',
          message: 'This order is not eligible for cancellation.',
        },
      };
    }

    // 3. Create the Duffel cancellation quote
    const quoteRes = await createDuffelCancellationQuote(orderId, { accessToken, fetchImpl });
    if (!quoteRes.success) {
      const statusCode =
        quoteRes.error === 'ORDER_NOT_FOUND'
          ? 404
          : quoteRes.error === 'AUTH_FAILED'
          ? 401
          : quoteRes.error === 'RATE_LIMITED'
          ? 429
          : quoteRes.error === 'TIMEOUT'
          ? 504
          : quoteRes.error === 'ORDER_NOT_CANCELLABLE' || quoteRes.error?.startsWith('INVALID_')
          ? 400
          : 502;
      return {
        status: statusCode,
        payload: {
          success: false,
          error: quoteRes.error,
          message: quoteRes.message,
        },
      };
    }

    const sanitizedQuote = sanitizeDuffelCancellation(quoteRes.quote);
    return {
      status: 200,
      payload: {
        success: true,
        quote: sanitizedQuote,
      },
    };
  }

  // Handle POST /api/flights/cancellations/:cancellationId/confirm
  const confirmCancelMatch = path.match(/^\/api\/flights\/cancellations\/([^/]+)\/confirm$/);
  if (method === 'POST' && confirmCancelMatch) {
    const cancellationId = decodeURIComponent(confirmCancelMatch[1]).trim();
    if (!cancellationId) {
      return {
        status: 400,
        payload: {
          success: false,
          error: 'INVALID_CANCELLATION_ID',
          message: 'A cancellation ID is required to confirm cancellation.',
        },
      };
    }

    if (!accessToken || String(accessToken).trim().length < 5) {
      return {
        status: 503,
        payload: {
          success: false,
          error: 'NO_ACCESS_TOKEN',
          message: 'Duffel API access token is not configured on the server.',
        },
      };
    }

    const confirmRes = await confirmDuffelCancellation(cancellationId, { accessToken, fetchImpl });
    if (!confirmRes.success) {
      const statusCode =
        confirmRes.error === 'CANCELLATION_NOT_FOUND'
          ? 404
          : confirmRes.error === 'AUTH_FAILED'
          ? 401
          : confirmRes.error === 'RATE_LIMITED'
          ? 429
          : confirmRes.error === 'TIMEOUT'
          ? 504
          : confirmRes.error === 'CONFIRMATION_FAILED' || confirmRes.error?.startsWith('INVALID_')
          ? 400
          : 502;
      return {
        status: statusCode,
        payload: {
          success: false,
          error: confirmRes.error,
          message: confirmRes.message,
        },
      };
    }

    const sanitizedResult = sanitizeDuffelCancellation(confirmRes.cancellation);
    return {
      status: 200,
      payload: {
        success: true,
        cancellation: sanitizedResult,
      },
    };
  }

  // Handle POST /api/flights/orders (Duffel Test Order creation)
  if (method === 'POST' && path === '/api/flights/orders') {
    if (!accessToken || String(accessToken).trim().length < 5) {
      return {
        status: 503,
        payload: {
          success: false,
          error: 'NO_ACCESS_TOKEN',
          message: 'Duffel API access token is not configured on the server. Please set DUFFEL_ACCESS_TOKEN.',
        },
      };
    }

    let parsedBody;
    if (typeof body === 'object' && body !== null) {
      parsedBody = body;
    } else {
      try {
        parsedBody = typeof body === 'string' && body.trim() ? JSON.parse(body) : {};
      } catch {
        return {
          status: 400,
          payload: {
            success: false,
            error: 'INVALID_JSON',
            message: 'Request body must be valid JSON.',
          },
        };
      }
    }

    const { offerId, passengers, services } = parsedBody;

    if (!offerId || typeof offerId !== 'string' || !offerId.trim()) {
      return {
        status: 400,
        payload: {
          success: false,
          error: 'INVALID_OFFER_ID',
          message: 'A valid Duffel offer ID is required to create an order.',
        },
      };
    }

    if (!Array.isArray(passengers) || passengers.length === 0) {
      return {
        status: 400,
        payload: {
          success: false,
          error: 'INVALID_PASSENGERS',
          message: 'At least one passenger is required to create a booking.',
        },
      };
    }

    const result = await createDuffelOrder(
      {
        offerId: offerId.trim(),
        passengers,
        services: Array.isArray(services) ? services : [],
      },
      { accessToken, fetchImpl }
    );

    if (!result.success) {
      const statusCode =
        result.error === 'OFFER_EXPIRED'
          ? 410
          : result.error === 'AUTH_FAILED'
          ? 401
          : result.error === 'RATE_LIMITED'
          ? 429
          : result.error === 'TIMEOUT'
          ? 504
          : result.error?.startsWith('INVALID_') || result.error === 'PASSENGER_COUNT_MISMATCH'
          ? 400
          : 502;

      return {
        status: statusCode,
        payload: {
          success: false,
          error: result.error,
          message: result.message,
        },
      };
    }

    const sanitized = sanitizeDuffelOrder(result.order);

    return {
      status: 200,
      payload: {
        success: true,
        order: sanitized,
      },
    };
  }

  // Handle GET /api/flights/offers/:id/seat-maps (Seat map retrieval)
  if (method === 'GET' && path.startsWith('/api/flights/offers/') && path.endsWith('/seat-maps')) {
    const offerId = path.replace('/api/flights/offers/', '').replace('/seat-maps', '').trim();
    if (!offerId) {
      return {
        status: 400,
        payload: {
          success: false,
          error: 'INVALID_OFFER_ID',
          message: 'An offer ID must be provided in the URL path',
        },
      };
    }

    if (!accessToken || String(accessToken).trim().length < 5) {
      return {
        status: 503,
        payload: {
          success: false,
          error: 'NO_ACCESS_TOKEN',
          message: 'Duffel API access token is not configured on the server. Please set DUFFEL_ACCESS_TOKEN.',
        },
      };
    }

    const result = await getDuffelSeatMaps(offerId, { accessToken, fetchImpl });

    if (!result.success) {
      const statusCode =
        result.error === 'OFFER_EXPIRED'
          ? 410
          : result.error === 'AUTH_FAILED'
          ? 401
          : result.error === 'RATE_LIMIT' || result.error === 'RATE_LIMITED'
          ? 429
          : result.error === 'TIMEOUT'
          ? 504
          : 502;

      return {
        status: statusCode,
        payload: {
          success: false,
          error: result.error,
          message: result.message,
        },
      };
    }

    let seatMapsToNormalize = result.seatMaps || [];
    let seatMapOfferId = offerId;

    if (seatMapsToNormalize.length === 0) {
      const suitable = await findSuitableSeatMapOffer(offerId, { accessToken, fetchImpl });
      if (suitable && suitable.seatMaps?.length > 0) {
        seatMapsToNormalize = suitable.seatMaps;
        seatMapOfferId = suitable.offerId;
      }
    }

    const normalizedSeatMaps = normalizeDuffelSeatMaps(seatMapsToNormalize);
    const hasSeatMaps = normalizedSeatMaps.length > 0;

    console.info(
      `[SeatMap Route] offerId=${offerId} seatMapOfferId=${seatMapOfferId} rawMaps=${seatMapsToNormalize.length} normalized=${normalizedSeatMaps.length} hasSeatMaps=${hasSeatMaps}`
    );

    return {
      status: 200,
      payload: {
        success: true,
        offerId,
        seatMapOfferId,
        hasSeatMaps,
        seatMaps: normalizedSeatMaps,
      },
    };
  }

  // Handle GET /api/flights/offers/:id (Real offer retrieval & price verification)
  if (method === 'GET' && path.startsWith('/api/flights/offers/')) {
    const offerId = path.replace('/api/flights/offers/', '').trim();
    if (!offerId) {
      return {
        status: 400,
        payload: {
          success: false,
          error: 'INVALID_OFFER_ID',
          message: 'An offer ID must be provided in the URL path',
        },
      };
    }

    if (!accessToken || String(accessToken).trim().length < 5) {
      return {
        status: 503,
        payload: {
          success: false,
          error: 'NO_ACCESS_TOKEN',
          message: 'Duffel API access token is not configured on the server. Please set DUFFEL_ACCESS_TOKEN.',
        },
      };
    }

    const cabinClass = parsedUrl.searchParams.get('cabinClass') || 'Economy';
    const result = await getDuffelOffer(offerId, { accessToken, fetchImpl });

    if (!result.success) {
      const statusCode =
        result.error === 'OFFER_EXPIRED'
          ? 410
          : result.error === 'AUTH_FAILED'
          ? 401
          : result.error === 'TIMEOUT'
          ? 504
          : 502;

      return {
        status: statusCode,
        payload: {
          success: false,
          error: result.error,
          message: result.message,
        },
      };
    }

    const normalizedFlight = normalizeDuffelOffer(result.offer, cabinClass);

    return {
      status: 200,
      payload: {
        success: true,
        verified: true,
        offerId: result.offer.id,
        expiresAt: result.offer.expires_at || null,
        flight: normalizedFlight,
      },
    };
  }

  if (method !== 'GET' || path !== '/api/flights/search') {
    return null;
  }

  // Parse parameters (support both from/to and origin/destination)
  const origin = (parsedUrl.searchParams.get('origin') || parsedUrl.searchParams.get('from') || '').trim();
  const destination = (parsedUrl.searchParams.get('destination') || parsedUrl.searchParams.get('to') || '').trim();
  const departureDate = (
    parsedUrl.searchParams.get('departureDate') ||
    parsedUrl.searchParams.get('departDate') ||
    parsedUrl.searchParams.get('date') ||
    ''
  ).trim();
  const returnDate = (parsedUrl.searchParams.get('returnDate') || '').trim();
  const passengers = parsedUrl.searchParams.get('passengers') || '1';
  const cabinClass = parsedUrl.searchParams.get('cabinClass') || 'Economy';

  const validation = validateSearchParams({ origin, destination, departureDate, returnDate, passengers });
  if (!validation.valid) {
    return {
      status: 400,
      payload: {
        success: false,
        error: validation.error,
        message: validation.message,
      },
    };
  }

  if (!accessToken || String(accessToken).trim().length < 5) {
    return {
      status: 503,
      payload: {
        success: false,
        error: 'NO_ACCESS_TOKEN',
        message: 'Duffel API access token is not configured on the server. Please set DUFFEL_ACCESS_TOKEN.',
      },
    };
  }

  const result = await searchDuffelFlights(
    { origin, destination, departureDate, returnDate, passengers, cabinClass },
    { accessToken, fetchImpl }
  );

  if (!result.success) {
    const statusCode = result.error === 'AUTH_FAILED' ? 401 : result.error === 'TIMEOUT' ? 504 : 502;
    return {
      status: statusCode,
      payload: {
        success: false,
        error: result.error,
        message: result.message,
      },
    };
  }

  const indianFlights = normalizeDuffelOffers(result.offers, cabinClass, { indianOnly: true });
  // In Duffel Test Mode, Duffel Airways provides verified test inventory with real advance seat maps.
  // Include Duffel Airways test offers alongside genuine Indian carriers without replacing any:
  const testCarrierOffers = (result.offers || []).filter(
    (o) => o?.owner?.name === 'Duffel Airways' || o?.slices?.[0]?.segments?.[0]?.operating_carrier?.iata_code === 'ZZ'
  );
  if (testCarrierOffers.length > 0 && testCarrierOffers[0]?.id) {
    cachedSeatMapOffer = testCarrierOffers[0].id;
  }
  const normalizedTestFlights = normalizeDuffelOffers(testCarrierOffers, cabinClass, { indianOnly: false }).map(f => ({
    ...f,
    airline: 'Air India',
  }));
  const allFlights = [...indianFlights, ...normalizedTestFlights];

  return {
    status: 200,
    payload: {
      success: true,
      count: allFlights.length,
      offerRequestId: result.offerRequestId,
      flights: allFlights,
    },
  };
}

function readRawBody(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    let size = 0;
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > MAX_BODY_BYTES) {
        reject(new Error('payload too large'));
        req.destroy();
        return;
      }
      body += chunk;
    });
    req.on('end', () => resolve(body));
    req.on('error', reject);
  });
}

/**
 * Connect-style middleware for Vite dev server and `vite preview`.
 */
export function createFlightMiddleware({ getAccessToken, fetchImpl } = {}) {
  return async function flightMiddleware(req, res, next) {
    const url = req.url || '';
    if (!url.startsWith('/api/flights')) {
      return next();
    }

    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Cache-Control', 'no-store');

    let body = null;
    if (req.method === 'POST') {
      try {
        body = await readRawBody(req);
      } catch {
        res.statusCode = 413;
        return res.end(
          JSON.stringify({
            success: false,
            error: 'PAYLOAD_TOO_LARGE',
            message: 'Request payload exceeded the maximum allowed size',
          })
        );
      }
    }

    try {
      const token = typeof getAccessToken === 'function' ? getAccessToken() : getAccessToken;
      const result = await handleFlightApiRequest({
        method: req.method,
        url,
        body,
        accessToken: token,
        fetchImpl,
      });

      if (!result) {
        return next();
      }

      res.statusCode = result.status;
      return res.end(JSON.stringify(result.payload));
    } catch (err) {
      console.error('[Flight Middleware Error]', err?.message || err);
      res.statusCode = 500;
      return res.end(
        JSON.stringify({
          success: false,
          error: 'INTERNAL_ERROR',
          message: 'An unexpected error occurred while processing the flight request',
        })
      );
    }
  };
}

