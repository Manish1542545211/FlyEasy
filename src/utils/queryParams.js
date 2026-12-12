// Query-parameter helpers for the booking flow.
// The parameter names and defaults are part of the app's URL contract.

import { todayISO } from './format.js';

export function buildSearchQuery({
  from,
  to,
  departDate,
  passengers,
  cabinClass,
  returnDate,
  tripType,
}) {
  const params = new URLSearchParams({
    from: from || '',
    to: to || '',
    departDate: departDate || '',
    passengers: String(passengers || 1),
    cabinClass: cabinClass || 'Economy',
  });
  if (returnDate) {
    params.set('returnDate', returnDate);
  }
  if (tripType) {
    params.set('tripType', tripType);
  }
  return params.toString();
}

/** Reads and normalises the shared booking-flow search parameters. */
export function readSearchParams(searchParams) {
  return {
    from: searchParams.get('from') || '',
    to: searchParams.get('to') || '',
    departDate: searchParams.get('departDate') || '',
    returnDate: searchParams.get('returnDate') || '',
    tripType: searchParams.get('tripType') || (searchParams.get('returnDate') ? 'round-trip' : 'one-way'),
    passengersRaw: searchParams.get('passengers') || '',
    passengers: searchParams.get('passengers') ? Number(searchParams.get('passengers')) : null,
    cabinClass: searchParams.get('cabinClass') || '',
  };
}

/** Defaults used by the results page when parameters are absent. */
export function readResultsParams(searchParams) {
  return {
    from: searchParams.get('from') || 'DEL',
    to: searchParams.get('to') || 'BOM',
    departDate: searchParams.get('departDate') || todayISO(),
    returnDate: searchParams.get('returnDate') || '',
    tripType: searchParams.get('tripType') || (searchParams.get('returnDate') ? 'round-trip' : 'one-way'),
    passengers: Number(searchParams.get('passengers')) || 1,
    cabinClass: searchParams.get('cabinClass') || 'Economy',
  };
}

/** The flow parameters forwarded from flight details onwards. */
export function readFlowParams(searchParams) {
  return {
    from: searchParams.get('from') || '',
    to: searchParams.get('to') || '',
    departDate: searchParams.get('departDate') || '',
    returnDate: searchParams.get('returnDate') || '',
    tripType: searchParams.get('tripType') || (searchParams.get('returnDate') ? 'round-trip' : 'one-way'),
    passengers: searchParams.get('passengers') || '1',
    cabinClass: searchParams.get('cabinClass') || 'Economy',
  };
}
