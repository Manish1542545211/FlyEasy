import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useRef } from 'react';
import {
  BOOKINGS_ACTIONS,
  bookingsReducer,
  initBookingsState,
  selectBookingById,
  selectBookingCount,
} from './bookingsReducer.js';
import {
  BOOKINGS_STORAGE_KEY,
  getUserBookingsKey,
  parseBookings,
  readBookings,
  writeBookings,
} from '../services/bookingsStorage.js';
import { createBookingRecord } from '../features/booking/bookingDraft.js';
import { getFlightOrder } from '../services/flightsService.js';
import AuthContext from './AuthContext.jsx';

const BookingsContext = createContext(null);

export function BookingsProvider({ children }) {
  // Read auth context optionally (safe in test harnesses where AuthProvider is not rendered)
  const auth = useContext(AuthContext);
  const currentUid = auth ? (auth.user?.uid || null) : undefined;

  const [state, dispatch] = useReducer(bookingsReducer, undefined, () =>
    initBookingsState(readBookings(currentUid))
  );

  // Synchronize state when user transitions (login, logout, switch account)
  const lastUidRef = useRef(currentUid);
  useEffect(() => {
    if (lastUidRef.current === currentUid) return;
    lastUidRef.current = currentUid;
    const nextBookings = readBookings(currentUid);
    dispatch({ type: BOOKINGS_ACTIONS.HYDRATE, bookings: nextBookings });
  }, [currentUid]);

  // Persist mutations to the user-scoped storage key
  useEffect(() => {
    if (state.revision === 0) return;
    if (!writeBookings(state.bookings, currentUid)) {
      dispatch({
        type: BOOKINGS_ACTIONS.STORAGE_ERROR,
        message: 'Your booking could not be saved to this browser.',
      });
    }
  }, [state.bookings, state.revision, currentUid]);

  // Optional cross-tab sync (filtered to active user storage key)
  useEffect(() => {
    const activeKey = getUserBookingsKey(currentUid);
    if (!activeKey) return;

    function handleStorage(event) {
      if (event.key !== activeKey) return;
      dispatch({ type: BOOKINGS_ACTIONS.HYDRATE, bookings: parseBookings(event.newValue, false) });
    }
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, [currentUid]);

  /**
   * Adds a booking associated with the current user and returns it synchronously.
   */
  const addBooking = useCallback((bookingData) => {
    const booking = createBookingRecord({
      ...bookingData,
      ...(currentUid ? { userId: currentUid } : {}),
    });
    dispatch({ type: BOOKINGS_ACTIONS.ADD, booking });
    return booking;
  }, [currentUid]);

  const cancelBooking = useCallback((id) => {
    dispatch({ type: BOOKINGS_ACTIONS.CANCEL, id });
  }, []);

  const updateBooking = useCallback((id, fields) => {
    dispatch({ type: BOOKINGS_ACTIONS.UPDATE, id, fields });
  }, []);

  /**
   * Synchronizes active user's Duffel test-order bookings with Duffel state.
   */
  const syncDuffelBookings = useCallback(async () => {
    const duffelBookings = state.bookings.filter(
      (b) => b.isDuffelTestOrder && b.duffelOrderId && b.duffelOrderId.startsWith('ord_')
    );
    if (duffelBookings.length === 0) return;

    const results = await Promise.allSettled(
      duffelBookings.map(async (booking) => {
        const res = await getFlightOrder(booking.duffelOrderId);
        if (!res.success || !res.order) return null;

        const order = res.order;
        const fields = {};

        // Sync authoritative fields from Duffel
        if (order.bookingReference) fields.bookingReference = order.bookingReference;
        if (order.totalAmount) fields.price = Math.round(parseFloat(order.totalAmount));
        if (order.totalCurrency) fields.currency = order.totalCurrency;
        if (order.status) fields.status = order.status;
        if (order.providerStatus) fields.providerStatus = order.providerStatus;
        if (order.liveMode !== undefined) fields.liveMode = order.liveMode;
        if (Array.isArray(order.availableActions)) fields.availableActions = order.availableActions;
        if (order.canCancel !== undefined) fields.canCancel = order.canCancel;
        if (order.cancelledAt !== undefined) fields.cancelledAt = order.cancelledAt;
        if (Array.isArray(order.passengers) && order.passengers.length > 0) {
          fields.duffelPassengers = order.passengers;
        }
        if (Array.isArray(order.services) && order.services.length > 0) {
          fields.duffelServices = order.services;
        }
        fields.lastSyncedAt = new Date().toISOString();

        dispatch({ type: BOOKINGS_ACTIONS.UPDATE, id: booking.id, fields });
        return booking.id;
      })
    );

    return results;
  }, [state.bookings]);

  // Sync on mount
  const didSync = useRef(false);
  useEffect(() => {
    if (didSync.current) return;
    didSync.current = true;
    syncDuffelBookings();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  /** Lookup that also re-reads storage defensively right after a mutation. */
  const getBookingById = useCallback(
    (id) => {
      const fromState = selectBookingById(state, id);
      if (fromState) return fromState;
      if (state.revision === 0) return null;
      return readBookings(currentUid).find((booking) => booking.id === id) || null;
    },
    [state, currentUid]
  );

  const value = useMemo(
    () => ({
      bookings: state.bookings,
      bookingCount: selectBookingCount(state),
      storageError: state.storageError,
      addBooking,
      cancelBooking,
      updateBooking,
      getBookingById,
      syncDuffelBookings,
    }),
    [state, addBooking, cancelBooking, updateBooking, getBookingById, syncDuffelBookings]
  );

  return <BookingsContext.Provider value={value}>{children}</BookingsContext.Provider>;
}

export function useBookings() {
  const context = useContext(BookingsContext);
  if (!context) {
    throw new Error('useBookings must be used within a BookingsProvider');
  }
  return context;
}

export default BookingsContext;
