const STORAGE_KEY = 'flyeasy_user_bookings';

const DEFAULT_BOOKINGS = [
  {
    id: 'BK-789012',
    flightId: 'FE-101',
    airline: 'IndiGo Express',
    flightNumber: '6E-2041',
    from: 'DEL',
    fromCity: 'New Delhi',
    to: 'BOM',
    toCity: 'Mumbai',
    departureTime: '06:15 AM',
    arrivalTime: '08:30 AM',
    date: new Date(Date.now() + 86400000 * 3).toISOString().split('T')[0],
    passengerName: 'Aarav Sharma',
    passengerEmail: 'aarav.sharma@student.edu.in',
    passengerPhone: '+91 98765 43210',
    seatNumber: '14B',
    cabinClass: 'Economy',
    price: 4850,
    gate: 'T3 - 15B',
    status: 'Confirmed',
    bookedAt: new Date().toISOString(),
  }
];

export function getBookings() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed)) {
        return parsed;
      }
    }
  } catch (e) {
    console.error('Failed to parse bookings from localStorage', e);
  }
  return DEFAULT_BOOKINGS;
}

export function saveBookings(bookings) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(bookings));
  } catch (e) {
    console.error('Failed to save bookings to localStorage', e);
  }
  window.dispatchEvent(new CustomEvent('flyeasy:bookings-changed', { detail: bookings }));
}

export function addBooking(newBookingData) {
  const bookings = getBookings();
  const bookingId = 'BK-' + Math.floor(100000 + Math.random() * 900000);
  const gates = ['T3 - Gate 12', 'T2 - Gate 08', 'T1 - Gate 04', 'T3 - Gate 15B'];
  const randomGate = gates[Math.floor(Math.random() * gates.length)];

  const createdBooking = {
    id: bookingId,
    ...newBookingData,
    seatNumber: newBookingData.seatNumber || newBookingData.passengers?.[0]?.seatNumber || '14B',
    gate: randomGate,
    status: 'Confirmed',
    bookedAt: new Date().toISOString(),
  };

  const updatedBookings = [createdBooking, ...bookings];
  saveBookings(updatedBookings);
  return createdBooking;
}

export function cancelBooking(id) {
  const bookings = getBookings();
  const updatedBookings = bookings.filter((item) => item.id !== id);
  saveBookings(updatedBookings);
}

export function getBookingById(id) {
  const bookings = getBookings();
  return bookings.find((b) => b.id === id);
}

export function onBookingsChanged(callback) {
  window.addEventListener('flyeasy:bookings-changed', () => {
    callback(getBookings());
  });
}
