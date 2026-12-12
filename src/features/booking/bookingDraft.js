// Builds a complete booking record outside of the reducer so the caller can
// navigate to the confirmation page with the new id synchronously.

import { randomBookingId, randomGate } from '../../utils/ids.js';

/**
 * @param {object} data booking payload assembled by the passenger-details page
 * @returns {object} the created booking (same field order/shape as before)
 */
export function createBookingRecord(data) {
  const id = data?.id || (data?.bookingReference ? String(data.bookingReference) : randomBookingId());
  return {
    ...data,
    id,
    seatNumber: data?.seatNumber || data?.passengers?.[0]?.seatNumber || '14B',
    gate: data?.gate || randomGate(),
    status: data?.status || 'Confirmed',
    bookedAt: data?.bookedAt || new Date().toISOString(),
  };
}

/**
 * Derives the passenger-details draft (`seats` + count semantics) from query
 * parameters. Kept separate from the page so it can be unit tested.
 */
export function readSeatsFromParams(seatsParam, passengersParam) {
  const seatsList = seatsParam ? seatsParam.split(',') : [];
  return {
    seatsList,
    passengerCount: seatsList.length || Number(passengersParam),
  };
}
