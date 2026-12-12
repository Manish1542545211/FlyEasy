// Booking identifier helpers. The formats are kept identical to the original
// implementation so existing stored bookings and UI copy stay consistent.

const GATES = ['T3 - Gate 12', 'T2 - Gate 08', 'T1 - Gate 04', 'T3 - Gate 15B'];

/** Generates a booking reference such as "BK-419283". */
export function randomBookingId() {
  return 'BK-' + Math.floor(100000 + Math.random() * 900000);
}

/** Picks a random gate from the same fixed list used before. */
export function randomGate() {
  return GATES[Math.floor(Math.random() * GATES.length)];
}

/** Creates a reference like "BK-TEST" for fixtures/tests. */
export function fixedBookingId(suffix) {
  return `BK-${suffix}`;
}
