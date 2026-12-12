// Seat map configuration + row builder (10 rows x A/B/C/D with an aisle gap
// after column B — preserved exactly, including the booked-seat list).

export const UNAVAILABLE_SEATS = ['1B', '2C', '4A', '5D', '7B', '9C'];
export const SEAT_COLUMNS = ['A', 'B', 'C', 'D'];
export const TOTAL_ROWS = 10;
export const AISLE_AFTER_COLUMN_INDEX = 2;

/** Builds the seat rows consumed by the seat-selection page. */
export function buildSeatRows() {
  return Array.from({ length: TOTAL_ROWS }, (_, rowIndex) => {
    const rowNum = rowIndex + 1;
    const label = String(rowNum).padStart(2, '0');
    const seats = SEAT_COLUMNS.map((column, columnIndex) => {
      const seatLabel = `${rowNum}${column}`;
      return {
        seatLabel,
        column,
        columnIndex,
        isBooked: UNAVAILABLE_SEATS.includes(seatLabel),
        showAisleBefore: columnIndex === AISLE_AFTER_COLUMN_INDEX,
      };
    });
    return { rowNum, label, seats };
  });
}

/** All seat labels in layout order (used by tests). */
export function allSeatLabels() {
  return buildSeatRows().flatMap((row) => row.seats.map((seat) => seat.seatLabel));
}
