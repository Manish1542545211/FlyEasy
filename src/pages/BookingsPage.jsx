import { useNavigate } from 'react-router';
import Icon from '../components/icons/Icon.jsx';
import BoardingPass from '../components/BoardingPass.jsx';
import { useBookings } from '../context/BookingsContext.jsx';
import { useUi } from '../context/UiContext.jsx';

export function BookingsPage() {
  const navigate = useNavigate();
  const { bookings, cancelBooking } = useBookings();
  const { confirm } = useUi();

  async function handleCancel(bookingId) {
    const targetBooking = bookings.find((b) => b.id === bookingId);
    if (targetBooking?.isDuffelTestOrder) {
      if (targetBooking.status === 'Cancelled') return;
      await confirm({
        title: 'Duffel Order Cancellation',
        message:
          'Direct online cancellation for Duffel test orders is not supported in this phase. Your booking remains active and unchanged.',
        confirmLabel: 'Understood',
        cancelLabel: '',
      });
      return;
    }
    const ok = await confirm({
      title: 'Cancel Booking',
      message: 'Are you sure you want to cancel this flight reservation?',
      confirmLabel: 'Yes, Cancel',
      cancelLabel: 'Keep Booking',
    });
    if (ok) {
      cancelBooking(bookingId);
    }
  }

  return (
    <div className="my-bookings-page animate-fade-in">
      <div className="page-banner glass-panel">
        <div className="banner-container">
          <div className="banner-text">
            <span className="kicker">Passenger Dashboard</span>
            <h1>My Flight Bookings</h1>
            <p>View, print, and manage all your confirmed electronic boarding passes</p>
          </div>
        </div>
      </div>

      <div className="bookings-container">
        <div className="bookings-header-flex">
          <div className="summary-badge-wrap">
            <Icon name="bookmark" className="badge-icon" size={20} />
            <span>Active Reservations: <strong>{bookings.length}</strong></span>
          </div>

          <button
            type="button"
            className="btn btn-primary"
            id="book-new-flight-top-btn"
            onClick={() => navigate('/book')}
          >
            <Icon name="plusCircle" size={16} /> Book New Flight
          </button>
        </div>

        <div id="bookings-cards-mount">
          {bookings.length > 0 ? (
            <div className="boarding-passes-grid">
              {bookings.map((booking) => (
                <BoardingPass
                  key={booking.id}
                  booking={booking}
                  onCancel={booking.status === 'Cancelled' ? undefined : handleCancel}
                  showDetailLink={true}
                />
              ))}
            </div>
          ) : (
            <div className="empty-bookings-card glass-panel text-center">
              <div className="empty-icon-wrap">
                <Icon name="plane" className="empty-plane" size={48} />
              </div>
              <h2>No Active Flight Bookings Found</h2>
              <p>You haven't reserved any flights yet. Ready to embark on your next adventure?</p>
              <button
                type="button"
                className="btn btn-primary btn-lg mt-4"
                id="empty-book-first-btn"
                onClick={() => navigate('/book')}
              >
                <Icon name="plane" size={18} /> Book Your First Flight Now
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default BookingsPage;
