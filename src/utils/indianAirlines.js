// Indian Domestic Airline Identification and Filtering.
// FlyEasy is strictly an Indian domestic flight platform.
// Foreign airlines (American Airlines, British Airways, etc.) and synthetic carriers
// must not be displayed.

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
 * Checks whether a given flight belongs to a verified Indian domestic airline.
 * NEVER renames a foreign carrier into an Indian airline.
 *
 * @param {Object} flight
 * @returns {boolean}
 */
export function isIndianDomesticAirline(flight) {
  if (!flight || typeof flight !== 'object') return false;

  const code = (
    flight.carrierCode ||
    (flight.flightNumber ? flight.flightNumber.split('-')[0] : '') ||
    ''
  ).trim().toUpperCase();

  if (code && INDIAN_AIRLINE_IATA_CODES.has(code)) {
    return true;
  }

  const name = String(flight.airline || '').trim().toLowerCase();
  if (name && INDIAN_AIRLINE_NAMES.some((target) => name.includes(target))) {
    return true;
  }

  const raw = flight.rawOffer;
  if (raw && typeof raw === 'object') {
    const ownerCode = (raw.owner?.iata_code || '').trim().toUpperCase();
    if (ownerCode && INDIAN_AIRLINE_IATA_CODES.has(ownerCode)) {
      return true;
    }
    const ownerName = String(raw.owner?.name || '').trim().toLowerCase();
    if (ownerName && INDIAN_AIRLINE_NAMES.some((target) => ownerName.includes(target))) {
      return true;
    }
  }

  return false;
}

/**
 * Filters a list of flights to only include verified Indian domestic airlines.
 *
 * @param {Array} flights
 * @returns {Array}
 */
export function filterIndianDomesticFlights(flights) {
  if (!Array.isArray(flights)) return [];
  return flights.filter(isIndianDomesticAirline);
}
