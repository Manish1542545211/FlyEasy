// Duffel Flight Offer Normalizer for FlyEasy.
//
// Converts raw Duffel API (v2) flight offer objects into the FlyEasy flight
// schema required by FlightCard, ResultsPage, FlightDetailsPage, and personalizedRanking.

/** Known airline logos / emojis for Indian carriers. */
const AIRLINE_EMOJIS = {
  AI: '🇮🇳',
  '6E': '✈️',
  SG: '🌶️',
  UK: '🌟',
  QP: '⚡',
  IX: '🇮🇳',
  '9I': '🇮🇳',
  S5: '⭐',
  I5: '🇮🇳',
  S9: '✈️',
  IC: '🌊',
  '2T': '✈️',
  I7: '✈️',
  BA: '🇬🇧',
  AF: '🇫🇷',
  LH: '🇩🇪',
  EK: '🇦🇪',
  QR: '🇶🇦',
  SQ: '🇸🇬',
  UA: '🇺🇸',
  DL: '🇺🇸',
  AA: '🇺🇸',
};

export const EXCHANGE_RATES_TO_INR = {
  INR: 1,
  EUR: 90.0,
  USD: 85.0,
  GBP: 108.0,
  AED: 23.0,
  SGD: 64.0,
  AUD: 55.0,
  CAD: 62.0,
};

export function convertToINR(amount, fromCurrency = 'INR') {
  const numeric = typeof amount === 'number' ? amount : parseFloat(amount) || 0;
  if (!numeric || isNaN(numeric)) return 0;
  const curr = String(fromCurrency || 'INR').trim().toUpperCase();
  const rate = EXCHANGE_RATES_TO_INR[curr] ?? 90.0;
  return Math.round(numeric * rate);
}

/** Known city names by 3-letter IATA airport code for Indian airports. */
const AIRPORT_CITIES = {
  DEL: 'Delhi',
  BOM: 'Mumbai',
  BLR: 'Bengaluru',
  MAA: 'Chennai',
  CCU: 'Kolkata',
  HYD: 'Hyderabad',
  AMD: 'Ahmedabad',
  PNQ: 'Pune',
  GOI: 'Goa (Dabolim)',
  GOX: 'Goa (Mopa)',
  COK: 'Kochi',
  TRV: 'Thiruvananthapuram',
  CCJ: 'Kozhikode',
  CNN: 'Kannur',
  JAI: 'Jaipur',
  LKO: 'Lucknow',
  IXC: 'Chandigarh',
  ATQ: 'Amritsar',
  BUP: 'Bathinda',
  SXR: 'Srinagar',
  IXJ: 'Jammu',
  IXL: 'Leh',
  DED: 'Dehradun',
  PGH: 'Pantnagar',
  DHM: 'Dharamshala',
  KUU: 'Kullu',
  SLV: 'Shimla',
  UDR: 'Udaipur',
  JDH: 'Jodhpur',
  JSA: 'Jaisalmer',
  BKB: 'Bikaner',
  STV: 'Surat',
  BDQ: 'Vadodara',
  RAJ: 'Rajkot',
  BHU: 'Bhavnagar',
  IXK: 'Keshod',
  NAG: 'Nagpur',
  IXU: 'Aurangabad',
  KLH: 'Kolhapur',
  SAG: 'Shirdi',
  NDC: 'Nanded',
  VNS: 'Varanasi',
  IXD: 'Prayagraj',
  AYJ: 'Ayodhya',
  AGR: 'Agra',
  KNU: 'Kanpur',
  GKP: 'Gorakhpur',
  BEK: 'Bareilly',
  BHO: 'Bhopal',
  IDR: 'Indore',
  GWL: 'Gwalior',
  JLR: 'Jabalpur',
  HJR: 'Khajuraho',
  RPR: 'Raipur',
  BBI: 'Bhubaneswar',
  JRG: 'Jharsuguda',
  ROU: 'Rourkela',
  PAT: 'Patna',
  GAY: 'Gaya',
  DBR: 'Darbhanga',
  IXR: 'Ranchi',
  IXW: 'Jamshedpur',
  DGR: 'Durgapur',
  IXB: 'Bagdogra',
  CJB: 'Coimbatore',
  IXM: 'Madurai',
  TRZ: 'Tiruchirappalli',
  TCR: 'Thoothukudi',
  SXV: 'Salem',
  IXE: 'Mangaluru',
  HBX: 'Hubballi',
  IXG: 'Belagavi',
  MYQ: 'Mysuru',
  KJB: 'Kalaburagi',
  VTZ: 'Visakhapatnam',
  VGA: 'Vijayawada',
  TIR: 'Tirupati',
  RJA: 'Rajahmundry',
  CDP: 'Kadapa',
  GAU: 'Guwahati',
  DIB: 'Dibrugarh',
  IXS: 'Silchar',
  JRH: 'Jorhat',
  TEZ: 'Tezpur',
  IMF: 'Imphal',
  IXA: 'Agartala',
  DMU: 'Dimapur',
  AJL: 'Aizawl',
  SHL: 'Shillong',
  IXZ: 'Port Blair',
};

/** Formats an ISO datetime string into "hh:mm A" (e.g. "08:00 AM"). */
export function formatTime(isoString) {
  if (!isoString) return '12:00 PM';
  try {
    const d = new Date(isoString);
    if (isNaN(d.getTime())) return '12:00 PM';
    let hours = d.getHours();
    const minutes = d.getMinutes();
    const ampm = hours >= 12 ? 'PM' : 'AM';
    hours = hours % 12;
    hours = hours ? hours : 12;
    const padH = String(hours).padStart(2, '0');
    const padM = String(minutes).padStart(2, '0');
    return `${padH}:${padM} ${ampm}`;
  } catch {
    return '12:00 PM';
  }
}

/**
 * Formats an ISO 8601 duration (e.g., "PT2H15M" or "P0Y0M0DT2H15M0S")
 * or millisecond fallback into standard FlyEasy format: "2h 15m".
 */
export function formatDuration(durationStr, fallbackMs = 0) {
  if (typeof durationStr === 'string' && durationStr.startsWith('P')) {
    const tPart = durationStr.includes('T') ? durationStr.split('T')[1] : durationStr;
    const hMatch = tPart.match(/(\d+)H/);
    const mMatch = tPart.match(/(\d+)M/);
    const dMatch = durationStr.split('T')[0].match(/(\d+)D/);

    const days = dMatch ? parseInt(dMatch[1], 10) : 0;
    const hours = (hMatch ? parseInt(hMatch[1], 10) : 0) + days * 24;
    const minutes = mMatch ? parseInt(mMatch[1], 10) : 0;

    if (hMatch || mMatch || dMatch) {
      return `${hours}h ${minutes}m`;
    }
  }

  // Fallback: calculate from start to end millisecond diff
  if (fallbackMs > 0) {
    const totalMinutes = Math.round(fallbackMs / 60000);
    const h = Math.floor(totalMinutes / 60);
    const m = totalMinutes % 60;
    return `${h}h ${m}m`;
  }

  return '2h 15m';
}

/** Formats layover description when there are 2 or more segments. */
export function extractLayover(segments) {
  if (!Array.isArray(segments) || segments.length <= 1) return null;
  const first = segments[0];
  const second = segments[1];
  const stopCode = first.destination?.iata_code || 'TRANSIT';
  const stopCity = AIRPORT_CITIES[stopCode] || first.destination?.city_name || stopCode;

  try {
    const arrTime = new Date(first.arriving_at).getTime();
    const depTime = new Date(second.departing_at).getTime();
    const diffMins = Math.max(15, Math.round((depTime - arrTime) / 60000));
    const h = Math.floor(diffMins / 60);
    const m = diffMins % 60;
    const durStr = h > 0 ? `${h}h ${m}m` : `${m}m`;
    return `${durStr} layover in ${stopCity} (${stopCode})`;
  } catch {
    return `Layover in ${stopCity} (${stopCode})`;
  }
}

/**
 * Normalizes a single Duffel offer into the FlyEasy flight schema.
 *
 * @param {Object} offer Duffel offer item
 * @param {string} requestedCabin Selected cabin class
 * @returns {Object} FlyEasy flight model
 */
export function normalizeDuffelOffer(offer, requestedCabin = 'Economy') {
  if (!offer || typeof offer !== 'object') return null;

  const slice = offer.slices?.[0] || {};
  const segments = Array.isArray(slice.segments) ? slice.segments : [];
  const firstSeg = segments[0] || {};
  const lastSeg = segments[segments.length - 1] || firstSeg;

  const owner = offer.owner || {};
  const carrier = firstSeg.operating_carrier || firstSeg.marketing_carrier || owner;
  const carrierCode = (
    carrier.iata_code ||
    firstSeg.operating_carrier?.iata_code ||
    firstSeg.marketing_carrier?.iata_code ||
    owner.iata_code ||
    ''
  ).toUpperCase();
  const flightNum =
    firstSeg.operating_carrier_flight_number ||
    firstSeg.marketing_carrier_flight_number ||
    firstSeg.flight_number ||
    (firstSeg.id ? firstSeg.id.replace(/[^\d]/g, '').slice(-4) : '101');

  const originCode = firstSeg.origin?.iata_code || slice.origin?.iata_code || 'DEL';
  const originCity =
    AIRPORT_CITIES[originCode] || firstSeg.origin?.city_name || firstSeg.origin?.name || originCode;

  const destCode = lastSeg.destination?.iata_code || slice.destination?.iata_code || 'BOM';
  const destCity =
    AIRPORT_CITIES[destCode] || lastSeg.destination?.city_name || lastSeg.destination?.name || destCode;

  const depMs = new Date(firstSeg.departing_at).getTime();
  const arrMs = new Date(lastSeg.arriving_at).getTime();
  const fallbackDurationMs = !isNaN(depMs) && !isNaN(arrMs) ? arrMs - depMs : 0;

  const stopCount = Math.max(0, segments.length - 1);
  const stopsLabel = stopCount === 0 ? 'Non-stop' : `${stopCount} Stop${stopCount > 1 ? 's' : ''}`;
  const layoverInfo = extractLayover(segments);

  // Price parsing & centralized INR separation
  const rawTotalAmount = offer.total_amount ? String(offer.total_amount) : '0.00';
  const rawPrice = parseFloat(rawTotalAmount) || 0;
  const providerCurrency = String(offer.total_currency || 'INR').trim().toUpperCase();
  const providerAmount = !isNaN(parseFloat(rawTotalAmount)) && Number.isInteger(parseFloat(rawTotalAmount)) ? parseInt(rawTotalAmount, 10) : (parseFloat(rawTotalAmount) || rawTotalAmount);
  const displayAmount = providerCurrency === 'INR' ? Math.round(rawPrice) : convertToINR(rawPrice, providerCurrency);
  const displayCurrency = 'INR';
  const price = Math.round(rawPrice);
  const currency = offer.total_currency || 'INR';

  // Baggage allowances from Duffel offer passenger slices if available
  let cabinBaggage = '1 personal item';
  let checkInBaggage = 'Not included';
  const paxBaggages = firstSeg.passengers?.[0]?.baggages;
  if (Array.isArray(paxBaggages)) {
    const carryOn = paxBaggages.find((b) => b.type === 'carry_on');
    const checked = paxBaggages.find((b) => b.type === 'checked');
    if (carryOn && carryOn.quantity > 0) {
      const weightStr = carryOn.maximum_weight_kg ? ` (${carryOn.maximum_weight_kg} kg)` : (carryOn.weight ? ` (${carryOn.weight} kg)` : '');
      cabinBaggage = `${carryOn.quantity} cabin bag${carryOn.quantity > 1 ? 's' : ''}${weightStr}`;
    }
    if (checked && checked.quantity > 0) {
      const weightStr = checked.maximum_weight_kg ? ` (${checked.maximum_weight_kg} kg)` : (checked.weight ? ` (${checked.weight} kg)` : '');
      checkInBaggage = `${checked.quantity} checked bag${checked.quantity > 1 ? 's' : ''}${weightStr}`;
    }
  }

  // Amenities backed by provider data
  const amenities = [];
  const paxCabin = firstSeg.passengers?.[0]?.cabin;
  const paxAmenities = paxCabin?.amenities;
  if (paxAmenities) {
    if (paxAmenities.wifi?.available) {
      amenities.push(paxAmenities.wifi.cost === 'free' ? 'Free Wi-Fi' : 'Wi-Fi');
    }
    if (paxAmenities.power?.available) {
      amenities.push('Power Outlet');
    }
    if (paxAmenities.seat?.pitch) {
      amenities.push(`${paxAmenities.seat.pitch}" Seat Pitch`);
    }
  }

  // Fare conditions from Duffel
  const conditions = {
    refundBeforeDeparture: offer.conditions?.refund_before_departure?.allowed ?? null,
    changeBeforeDeparture: offer.conditions?.change_before_departure?.allowed ?? null,
    refundPenaltyAmount: offer.conditions?.refund_before_departure?.penalty_amount || null,
    changePenaltyAmount: offer.conditions?.change_before_departure?.penalty_amount || null,
  };

  // Detailed leg segments for multi-stop flights
  const detailedSegments = segments.map((seg) => ({
    id: seg.id,
    origin: seg.origin?.iata_code,
    originCity:
      AIRPORT_CITIES[seg.origin?.iata_code] || seg.origin?.city_name || seg.origin?.name || seg.origin?.iata_code,
    originTerminal: seg.origin_terminal || null,
    destination: seg.destination?.iata_code,
    destinationCity:
      AIRPORT_CITIES[seg.destination?.iata_code] ||
      seg.destination?.city_name ||
      seg.destination?.name ||
      seg.destination?.iata_code,
    destinationTerminal: seg.destination_terminal || null,
    departureTime: formatTime(seg.departing_at),
    departingAt: seg.departing_at,
    arrivalTime: formatTime(seg.arriving_at),
    arrivingAt: seg.arriving_at,
    duration: seg.duration ? formatDuration(seg.duration) : null,
    airline: seg.operating_carrier?.name || seg.marketing_carrier?.name || carrier.name || 'Commercial Airline',
    flightNumber: seg.operating_carrier_flight_number
      ? `${seg.operating_carrier?.iata_code || carrierCode}-${seg.operating_carrier_flight_number}`
      : `${carrierCode}-${flightNum}`,
    aircraft: seg.aircraft?.name || 'Commercial Jet',
  }));

  const baseAmount = offer.base_amount ? Math.round(parseFloat(offer.base_amount)) : price;
  const taxAmount = offer.tax_amount ? Math.round(parseFloat(offer.tax_amount)) : 0;

  return {
    id: offer.id,
    offerId: offer.id,
    carrierCode,
    airline: carrier.name || owner.name || 'Commercial Airline',
    logo: AIRLINE_EMOJIS[carrierCode] || '✈️',
    flightNumber: carrierCode ? `${carrierCode}-${flightNum}` : String(flightNum),
    from: originCode,
    fromCity: originCity,
    originTerminal: firstSeg.origin_terminal || null,
    to: destCode,
    toCity: destCity,
    destinationTerminal: lastSeg.destination_terminal || null,
    departureTime: formatTime(firstSeg.departing_at),
    arrivalTime: formatTime(lastSeg.arriving_at),
    duration: formatDuration(slice.duration, fallbackDurationMs),
    stops: stopsLabel,
    ...(layoverInfo ? { layover: layoverInfo } : {}),
    price,
    currency,
    displayAmount,
    displayCurrency,
    displayPrice: displayAmount,
    providerAmount,
    providerCurrency,
    providerPrice: price,
    baseAmount,
    taxAmount,
    displayBaseAmount: providerCurrency === 'INR' ? baseAmount : convertToINR(baseAmount, providerCurrency),
    displayTaxAmount: providerCurrency === 'INR' ? taxAmount : convertToINR(taxAmount, providerCurrency),
    fareBrandName: offer.fare_brand_name || null,
    cabinClass: requestedCabin,
    aircraft: firstSeg.aircraft?.name || 'Commercial Jet',
    seatsAvailable: 9, // Standard availability indicator for booking flow
    cabinBaggage,
    checkInBaggage,
    amenities,
    conditions,
    segments: detailedSegments,
    isTestInventory: !offer.live_mode,
    rawOffer: {
      id: offer.id,
      expiresAt: offer.expires_at || null,
      totalAmount: offer.total_amount,
      totalCurrency: offer.total_currency,
      owner: offer.owner?.name,
      passengers: Array.isArray(offer.passengers) ? offer.passengers : [],
    },
    offerPassengers: Array.isArray(offer.passengers) ? offer.passengers : [],
  };
}

/**
 * Set of approved Indian domestic carrier IATA codes.
 * FlyEasy is strictly an Indian domestic flight platform.
 */
export const INDIAN_AIRLINE_IATA_CODES = new Set([
  '6E', // IndiGo
  'AI', // Air India
  'IX', // Air India Express
  'QP', // Akasa Air
  'SG', // SpiceJet
  'UK', // Vistara
  '9I', // Alliance Air
  'S5', // Star Air
  'I5', // AIX Connect / AirAsia India
  'S9', // FlyBig
  'IC', // Fly91
  '2T', // TruJet
  'I7', // IndiaOne Air
]);

/**
 * Approved Indian airline name keywords for identification.
 * Only matched when verified as Indian domestic carriers.
 */
export const INDIAN_AIRLINE_NAMES = [
  'indigo',
  'interglobe',
  'air india',
  'air india express',
  'akasa',
  'spicejet',
  'vistara',
  'alliance air',
  'star air',
  'fly91',
  'flybig',
  'aix connect',
  'airasia india',
  'trujet',
  'indiaone',
];

/**
 * Determines whether a flight offer belongs to a verified Indian domestic airline.
 * Foreign airlines (American Airlines, British Airways, Duffel Airways, etc.) are strictly excluded.
 *
 * @param {Object} flight Normalized flight or raw Duffel offer
 * @returns {boolean} True if identified as a verified Indian domestic carrier
 */
export function isIndianDomesticAirline(flight) {
  if (!flight || typeof flight !== 'object') return false;

  // 1. Check carrier code if available
  const code = (
    flight.carrierCode ||
    (flight.flightNumber ? flight.flightNumber.split('-')[0] : '') ||
    ''
  ).trim().toUpperCase();

  if (code && INDIAN_AIRLINE_IATA_CODES.has(code)) {
    return true;
  }

  // 2. Check airline name
  const name = String(flight.airline || '').trim().toLowerCase();
  if (name && INDIAN_AIRLINE_NAMES.some((target) => name.includes(target))) {
    return true;
  }

  // 3. Check rawOffer metadata (owner / operating carrier)
  const raw = flight.rawOffer || flight;
  if (raw && typeof raw === 'object') {
    const ownerCode = (raw.owner?.iata_code || '').trim().toUpperCase();
    if (ownerCode && INDIAN_AIRLINE_IATA_CODES.has(ownerCode)) {
      return true;
    }
    const ownerName = String(raw.owner?.name || '').trim().toLowerCase();
    if (ownerName && INDIAN_AIRLINE_NAMES.some((target) => ownerName.includes(target))) {
      return true;
    }

    if (Array.isArray(raw.slices)) {
      for (const slice of raw.slices) {
        if (Array.isArray(slice?.segments)) {
          for (const seg of slice.segments) {
            const opCode = (seg.operating_carrier?.iata_code || seg.marketing_carrier?.iata_code || '').trim().toUpperCase();
            if (opCode && INDIAN_AIRLINE_IATA_CODES.has(opCode)) return true;
            const opName = String(seg.operating_carrier?.name || seg.marketing_carrier?.name || '').trim().toLowerCase();
            if (opName && INDIAN_AIRLINE_NAMES.some((target) => opName.includes(target))) return true;
          }
        }
      }
    }
  }

  return false;
}

/**
 * Filters a list of flights to retain only verified Indian domestic carriers.
 * NEVER renames a foreign airline or fabricates flight data.
 *
 * @param {Array} flights Array of flight objects
 * @returns {Array} Filtered list containing only Indian domestic carriers
 */
export function filterIndianDomesticFlights(flights) {
  if (!Array.isArray(flights)) return [];
  return flights.filter(isIndianDomesticAirline);
}

/**
 * Deduplicates effectively identical flight offers from Duffel.
 * Preserves real Duffel offer IDs, real schedules, flight numbers, and prices.
 * Keeps the offer with the lowest total price when multiple fare brands exist for the same flight service.
 *
 * @param {Array} flights Array of normalized flight objects
 * @returns {Array} Deduplicated flights
 */
export function deduplicateFlightOffers(flights) {
  if (!Array.isArray(flights)) return [];
  const map = new Map();

  for (const f of flights) {
    if (!f) continue;
    // Distinct physical flight schedule key:
    const key = [
      (f.from || '').toUpperCase(),
      (f.to || '').toUpperCase(),
      (f.flightNumber || '').toUpperCase(),
      (f.departureTime || '').trim(),
      (f.arrivalTime || '').trim(),
      (f.stops || '').trim(),
    ].join('|');

    if (!map.has(key)) {
      map.set(key, [f]);
    } else {
      map.get(key).push(f);
    }
  }

  const results = [];
  for (const list of map.values()) {
    // Sort offers in this flight group by price ascending
    list.sort((a, b) => (a.price || 0) - (b.price || 0));
    const lowest = { ...list[0] };

    // Build real fare options from provider offers without fabricating
    const fareOptions = list.map((item, index) => {
      const genuineTier = item.fareBrandName || (list.length > 1 ? `Offer ${index + 1}` : 'Flight Offer');
      return {
        id: item.id || item.offerId,
        offerId: item.offerId || item.id,
        tierName: genuineTier,
        fareBrandName: item.fareBrandName || null,
        price: item.price,
        displayPrice: item.displayAmount || item.price,
        displayAmount: item.displayAmount || item.price,
        currency: item.currency || 'INR',
        providerAmount: item.providerAmount || item.rawOffer?.totalAmount || String(item.price),
        providerCurrency: item.providerCurrency || item.rawOffer?.totalCurrency || item.currency || 'INR',
        cabinBaggage: item.cabinBaggage || null,
        checkInBaggage: item.checkInBaggage || null,
        conditions: item.conditions || {},
        amenities: item.amenities || [],
        seatSelection: item.seatSelection || null,
        features: [
          item.cabinBaggage ? `Cabin: ${item.cabinBaggage}` : null,
          item.checkInBaggage && item.checkInBaggage !== 'Not included' ? `Check-in: ${item.checkInBaggage}` : null,
          item.conditions?.changeBeforeDeparture === true ? 'Change allowed' : (item.conditions?.changeBeforeDeparture === false ? 'Non-changeable' : null),
          item.conditions?.refundBeforeDeparture === true ? 'Refund allowed' : (item.conditions?.refundBeforeDeparture === false ? 'Non-refundable' : null),
        ].filter(Boolean),
      };
    });
    lowest.fareOptions = fareOptions;
    results.push(lowest);
  }

  return results;
}

/**
 * Normalizes an array of Duffel offers.
 * Automatically enforces:
 * 1. Filtering for Indian domestic carriers only (drops British Airways, American Airlines, Duffel Airways, etc.)
 * 2. Deduplication of effectively identical offers while preserving real Duffel offer IDs and lowest prices.
 *
 * @param {Array} offers Raw Duffel offers
 * @param {string} requestedCabin
 * @param {Object} options { indianOnly: boolean, deduplicate: boolean }
 * @returns {Array} List of FlyEasy flight objects
 */
export function normalizeDuffelOffers(offers, requestedCabin = 'Economy', options = {}) {
  if (!Array.isArray(offers)) return [];
  const normalized = offers
    .map((offer) => normalizeDuffelOffer(offer, requestedCabin))
    .filter(Boolean);

  const shouldFilterIndian = options.indianOnly !== false;
  const filtered = shouldFilterIndian
    ? filterIndianDomesticFlights(normalized)
    : normalized;

  const shouldDeduplicate = options.deduplicate !== false;
  return shouldDeduplicate ? deduplicateFlightOffers(filtered) : filtered;
}

/**
 * Normalizes a single Duffel seat map object into the FlyEasy seat map structure.
 * Preserves seat map ID, segment ID, slice ID, cabin classes, deck, rows,
 * and seat elements with designator, availability, serviceId, price, currency, passengerId, disclosures.
 *
 * @param {Object} seatMap Raw Duffel seat map
 * @returns {Object} Normalized seat map
 */
export function normalizeDuffelSeatMap(seatMap) {
  if (!seatMap || typeof seatMap !== 'object') return null;

  const id = seatMap.id || null;
  const sliceId = seatMap.slice_id || null;
  const segmentId = seatMap.segment_id || null;

  const cabins = Array.isArray(seatMap.cabins)
    ? seatMap.cabins.map((cabin) => {
        const cabinClass = cabin.cabin_class || 'economy';
        const deck = cabin.deck ?? 0;
        const aisles = cabin.aisles ?? 1;

        const rows = Array.isArray(cabin.rows)
          ? cabin.rows.map((row, rowIndex) => {
              let rowNumber = null;
              const sections = Array.isArray(row.sections)
                ? row.sections.map((section) => {
                    const elements = Array.isArray(section.elements)
                      ? section.elements.map((el) => {
                          const type = el.type || 'empty';
                          const designator = el.designator || null;
                          if (designator && !rowNumber) {
                            const match = designator.match(/^(\d+)/);
                            if (match) rowNumber = match[1];
                          }

                          const services = Array.isArray(el.available_services) ? el.available_services : [];
                          const isAvailable = type === 'seat' && services.length > 0;
                          const primaryService = services[0] || null;
                          const rawServicePrice = primaryService ? parseFloat(primaryService.total_amount) || 0 : 0;
                          const providerSeatCurrency = primaryService?.total_currency || 'INR';
                          const displaySeatPrice = providerSeatCurrency === 'INR'
                            ? Math.round(rawServicePrice)
                            : convertToINR(rawServicePrice, providerSeatCurrency);

                          return {
                            id: el.id || null,
                            type,
                            designator,
                            name: el.name || null,
                            available: isAvailable,
                            serviceId: primaryService?.id || null,
                            price: Math.round(rawServicePrice),
                            currency: providerSeatCurrency,
                            displayPrice: displaySeatPrice,
                            displayAmount: displaySeatPrice,
                            displayCurrency: 'INR',
                            providerPrice: Math.round(rawServicePrice),
                            providerAmount: primaryService?.total_amount || '0.00',
                            providerCurrency: providerSeatCurrency,
                            passengerId: primaryService?.passenger_id || null,
                            disclosures: Array.isArray(el.disclosures) ? el.disclosures : [],
                          };
                        })
                      : [];
                    return elements;
                  })
                : [];

              return {
                rowNumber: rowNumber || String(rowIndex + 1),
                sections,
              };
            })
          : [];

        return {
          cabinClass,
          deck,
          aisles,
          rows,
        };
      })
    : [];

  return {
    id,
    sliceId,
    segmentId,
    cabins,
  };
}

/**
 * Normalizes an array of Duffel seat maps.
 *
 * @param {Array} seatMaps Raw Duffel seat maps array
 * @returns {Array} List of normalized seat maps
 */
export function normalizeDuffelSeatMaps(seatMaps) {
  if (!Array.isArray(seatMaps)) return [];
  return seatMaps.map(normalizeDuffelSeatMap).filter(Boolean);
}

/**
 * Sanitizes a Duffel order response into a safe FlyEasy order model.
 * Strips any sensitive or internal fields and provides consistent naming.
 *
 * @param {Object} order Raw Duffel order
 * @returns {Object} Sanitized order
 */
/**
 * Maps Duffel payment/order state to a FlyEasy-friendly display status.
 * Duffel orders don't have a simple top-level "status" string; the state
 * is determined by payment_status and whether the order was cancelled.
 */
function deriveDuffelOrderStatus(order) {
  if (!order || typeof order !== 'object') return { status: 'Confirmed', providerStatus: 'unknown' };

  // Duffel uses `cancelled_at` to indicate a cancelled order
  if (order.cancelled_at) {
    return { status: 'Cancelled', providerStatus: 'cancelled' };
  }

  const paymentStatus = order.payment_status;

  if (paymentStatus) {
    if (paymentStatus.awaiting_payment === true) {
      return { status: 'Awaiting Payment', providerStatus: 'awaiting_payment' };
    }
    if (paymentStatus.paid === true || paymentStatus.price_guarantee_expires_at) {
      return { status: 'Confirmed', providerStatus: 'confirmed' };
    }
  }

  // Default — if we have an order ID, it was created successfully
  return { status: 'Confirmed', providerStatus: 'confirmed' };
}

export function sanitizeDuffelOrder(order) {
  if (!order || typeof order !== 'object') return null;

  const { status, providerStatus } = deriveDuffelOrderStatus(order);
  const availableActions = Array.isArray(order.available_actions) ? order.available_actions : [];
  const canCancel = availableActions.includes('cancel') && !order.cancelled_at;

  return {
    id: order.id || null,
    bookingReference: order.booking_reference || order.booking_references?.[0] || null,
    totalAmount: order.total_amount || '0.00',
    totalCurrency: order.total_currency || 'INR',
    createdAt: order.created_at || new Date().toISOString(),
    status,
    providerStatus,
    availableActions,
    canCancel,
    cancelledAt: order.cancelled_at || null,
    paymentStatus: order.payment_status?.paid
      ? 'paid'
      : order.payment_status?.awaiting_payment
      ? 'awaiting_payment'
      : 'confirmed',
    liveMode: Boolean(order.live_mode),
    passengers: Array.isArray(order.passengers)
      ? order.passengers.map((p) => ({
          id: p.id,
          givenName: p.given_name || '',
          familyName: p.family_name || '',
          fullName: `${p.given_name || ''} ${p.family_name || ''}`.trim(),
          title: p.title || '',
          gender: p.gender || '',
          bornOn: p.born_on || '',
          email: p.email || '',
          phoneNumber: p.phone_number || '',
        }))
      : [],
    services: Array.isArray(order.services)
      ? order.services.map((s) => ({
          id: s.id,
          type: s.type || 'seat',
          designator: s.metadata?.designator || null,
          totalAmount: s.total_amount || '0.00',
          totalCurrency: s.total_currency || order.total_currency || 'INR',
          passengerIds: Array.isArray(s.passenger_ids) ? s.passenger_ids : [],
          segmentIds: Array.isArray(s.segment_ids) ? s.segment_ids : [],
        }))
      : [],
    slices: Array.isArray(order.slices)
      ? order.slices.map((slice) => ({
          id: slice.id,
          origin: slice.origin?.iata_code,
          originCity: AIRPORT_CITIES[slice.origin?.iata_code] || slice.origin?.city_name || slice.origin?.name,
          destination: slice.destination?.iata_code,
          destinationCity:
            AIRPORT_CITIES[slice.destination?.iata_code] ||
            slice.destination?.city_name ||
            slice.destination?.name,
          duration: slice.duration ? formatDuration(slice.duration) : null,
          segments: Array.isArray(slice.segments)
            ? slice.segments.map((seg) => ({
                id: seg.id,
                origin: seg.origin?.iata_code,
                destination: seg.destination?.iata_code,
                departingAt: seg.departing_at,
                departureTime: formatTime(seg.departing_at),
                arrivingAt: seg.arriving_at,
                arrivalTime: formatTime(seg.arriving_at),
                operatingCarrier: seg.operating_carrier?.name,
                operatingCarrierFlightNumber: seg.operating_carrier_flight_number,
                aircraft: seg.aircraft?.name,
              }))
            : [],
        }))
      : [],
    owner: {
      name: order.owner?.name || '',
      iataCode: order.owner?.iata_code || '',
    },
  };
}

/**
 * Normalizes a Duffel cancellation quote or confirmed cancellation response.
 *
 * @param {Object} cancellation Raw Duffel cancellation data
 * @returns {Object|null} Sanitized cancellation object
 */
export function sanitizeDuffelCancellation(cancellation) {
  if (!cancellation || typeof cancellation !== 'object') return null;

  return {
    id: cancellation.id || null,
    orderId: cancellation.order_id || null,
    refundAmount: cancellation.refund_amount || '0.00',
    refundCurrency: cancellation.refund_currency || 'INR',
    refundTo: cancellation.refund_to || 'original_form_of_payment',
    expiresAt: cancellation.expires_at || null,
    confirmedAt: cancellation.confirmed_at || null,
    createdAt: cancellation.created_at || null,
    liveMode: Boolean(cancellation.live_mode),
  };
}


