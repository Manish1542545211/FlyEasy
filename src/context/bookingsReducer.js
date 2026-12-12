// Bookings reducer — pure, fully unit-testable.
//
// `revision` only increments on user mutations, which lets the persistence
// effect avoid writing the seeded defaults on first load.

export const BOOKINGS_ACTIONS = {
  HYDRATE: 'BOOKINGS_HYDRATE',
  ADD: 'BOOKING_ADD',
  UPDATE: 'BOOKING_UPDATE',
  CANCEL: 'BOOKING_CANCEL',
  STORAGE_ERROR: 'BOOKINGS_STORAGE_ERROR',
};

export function initBookingsState(bookings) {
  return { bookings, revision: 0, storageError: null };
}

export function bookingsReducer(state, action) {
  switch (action.type) {
    case BOOKINGS_ACTIONS.HYDRATE:
      return { ...state, bookings: action.bookings, storageError: null };

    case BOOKINGS_ACTIONS.ADD:
      return {
        ...state,
        bookings: [action.booking, ...state.bookings],
        revision: state.revision + 1,
        storageError: null,
      };

    case BOOKINGS_ACTIONS.UPDATE: {
      const idx = state.bookings.findIndex((b) => b.id === action.id);
      if (idx === -1) return state;
      const updated = { ...state.bookings[idx], ...action.fields };
      const next = [...state.bookings];
      next[idx] = updated;
      return {
        ...state,
        bookings: next,
        revision: state.revision + 1,
        storageError: null,
      };
    }

    case BOOKINGS_ACTIONS.CANCEL:
      return {
        ...state,
        bookings: state.bookings.filter((item) => item.id !== action.id),
        revision: state.revision + 1,
        storageError: null,
      };

    case BOOKINGS_ACTIONS.STORAGE_ERROR:
      return { ...state, storageError: action.message };

    default:
      return state;
  }
}

/* ------------------------------- selectors ------------------------------- */

export function selectBookingCount(state) {
  return state.bookings.length;
}

export function selectBookingById(state, id) {
  return state.bookings.find((booking) => booking.id === id) || null;
}

export function selectBookingIds(state) {
  return state.bookings.map((booking) => booking.id);
}
