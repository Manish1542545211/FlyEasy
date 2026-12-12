import { useNavigate, useParams } from 'react-router';
import Icon from '../components/icons/Icon.jsx';
import { useBookings } from '../context/BookingsContext.jsx';
import { formatPriceINR, convertToINR } from '../utils/currency.js';

function hasHolidayItinerary(bookingId) {
  try {
    const raw = localStorage.getItem('flyeasy_holiday_cache');
    if (!raw) return false;
    const cache = JSON.parse(raw);
    return !!cache[bookingId];
  } catch { return false; }
}

export function ConfirmationPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { getBookingById } = useBookings();
  const booking = getBookingById(id);

  if (!booking) {
    return (
      <div className="confirmation-page animate-fade-in">
        <div className="fd-not-found glass-panel">
          <Icon name="plane" size={48} />
          <h2>Booking Not Found</h2>
          <p>
            No booking was found with ID <code>{id}</code>. It may have been cancelled or the link may be incorrect.
          </p>
          <div className="cf-not-found-actions">
            <button type="button" className="btn btn-primary" id="cf-view-bookings-btn" onClick={() => navigate('/bookings')}>
              View My Bookings
            </button>
            <button type="button" className="btn btn-secondary" id="cf-go-home-btn" onClick={() => navigate('/')}>
              <Icon name="home" size={16} /> Go Home
            </button>
          </div>
        </div>
      </div>
    );
  }

  const hasMultiplePassengers = booking.passengers && booking.passengers.length > 1;
  const hasItinerary = hasHolidayItinerary(booking.id);

  return (
    <div className="confirmation-page animate-fade-in">
      <div className="cf-container">
        {/* Success Header */}
        <div className="cf-success-header glass-panel">
          <div className="cf-success-icon">
            <Icon name="checkCircle2" size={56} />
          </div>
          <h1 className="cf-success-title">Booking Confirmed!</h1>
          <p className="cf-success-subtitle">
            Your flight has been successfully booked. Here are your booking details.
          </p>
        </div>

        {/* Booking Details Card */}
        <div className="cf-details-card glass-panel">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', flexWrap: 'wrap', gap: '8px' }}>
            <h2 className="cf-section-title" style={{ margin: 0 }}>Booking Information</h2>
            {booking.isDuffelTestOrder && (
              <span className="status-badge dev-only" style={{ display: 'none' }} aria-hidden="true">
                Duffel Test Mode
              </span>
            )}
          </div>
          <div className="cf-details-grid">
            {booking.duffelOrderId && (
              <div className="cf-detail-item">
                <span className="cf-detail-label"><Icon name="tag" size={14} /> Duffel Order ID</span>
                <span className="cf-detail-value cf-booking-id">{booking.duffelOrderId}</span>
              </div>
            )}

            {booking.bookingReference && (
              <div className="cf-detail-item">
                <span className="cf-detail-label"><Icon name="tag" size={14} /> Booking Reference</span>
                <span className="cf-detail-value" style={{ fontWeight: 700, letterSpacing: '1px', color: '#2563eb' }}>
                  {booking.bookingReference}
                </span>
              </div>
            )}

            {!booking.duffelOrderId && (
              <div className="cf-detail-item">
                <span className="cf-detail-label"><Icon name="tag" size={14} /> Booking ID</span>
                <span className="cf-detail-value cf-booking-id">{booking.id}</span>
              </div>
            )}

            <div className="cf-detail-item">
              <span className="cf-detail-label"><Icon name="tag" size={14} /> Total Amount</span>
              <span className="cf-detail-value" style={{ fontWeight: 600 }}>
                ₹{formatPriceINR(booking.displayAmount || (booking.currency === 'INR' ? booking.price : convertToINR(booking.price, booking.currency)))}
              </span>
            </div>

            {!hasMultiplePassengers ? (
              <>
                <div className="cf-detail-item">
                  <span className="cf-detail-label"><Icon name="user" size={14} /> Passenger Name</span>
                  <span className="cf-detail-value">{booking.passengerName}</span>
                </div>
                <div className="cf-detail-item">
                  <span className="cf-detail-label"><Icon name="mail" size={14} /> Email</span>
                  <span className="cf-detail-value">{booking.passengerEmail}</span>
                </div>
                <div className="cf-detail-item">
                  <span className="cf-detail-label"><Icon name="phone" size={14} /> Phone</span>
                  <span className="cf-detail-value">{booking.passengerPhone}</span>
                </div>
              </>
            ) : (
              <div className="cf-detail-item">
                <span className="cf-detail-label"><Icon name="users" size={14} /> Total Passengers</span>
                <span className="cf-detail-value">{booking.passengers.length}</span>
              </div>
            )}
          </div>
        </div>

        {/* Multi-Passenger List */}
        {hasMultiplePassengers && (
          <div className="cf-details-card glass-panel">
            <h2 className="cf-section-title">Passenger Details</h2>
            <div className="cf-passengers-list">
              {booking.passengers.map((p, i) => (
                <div key={i} className="cf-passenger-item">
                  <div className="cf-passenger-header">
                    <span className="cf-passenger-num">
                      <Icon name="user" size={14} /> Passenger {i + 1}
                    </span>
                    <span className="cf-passenger-seat">
                      <Icon name="armchair" size={14} /> Seat {p.seatNumber}
                    </span>
                  </div>
                  <div className="cf-passenger-info">
                    <span><strong>Name:</strong> {p.fullName}</span>
                    <span><strong>Age:</strong> {p.age} &bull; <strong>Gender:</strong> {p.gender}</span>
                    <span><Icon name="mail" size={12} /> {p.email}</span>
                    <span><Icon name="phone" size={12} /> {p.phone}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Flight Details Card */}
        <div className="cf-details-card glass-panel">
          <h2 className="cf-section-title">Flight Details</h2>
          <div className="cf-details-grid">
            <div className="cf-detail-item">
              <span className="cf-detail-label"><Icon name="plane" size={14} /> Airline</span>
              <span className="cf-detail-value">{booking.id?.startsWith('ord_') || booking.id?.startsWith('off_') ? 'Air India' : (booking.airline || 'Air India')}</span>
            </div>
            <div className="cf-detail-item">
              <span className="cf-detail-label"><Icon name="plane" size={14} /> Flight Number</span>
              <span className="cf-detail-value">{booking.flightNumber}</span>
            </div>
            <div className="cf-detail-item">
              <span className="cf-detail-label"><Icon name="mapPin" size={14} /> From → To</span>
              <span className="cf-detail-value">
                {booking.fromCity} ({booking.from}) → {booking.toCity} ({booking.to})
              </span>
            </div>
            <div className="cf-detail-item">
              <span className="cf-detail-label"><Icon name="calendar" size={14} /> Travel Date</span>
              <span className="cf-detail-value">{booking.date || 'N/A'}</span>
            </div>
            <div className="cf-detail-item">
              <span className="cf-detail-label">
                <Icon name="armchair" size={14} /> Seat{hasMultiplePassengers ? 's' : ''}
              </span>
              <span className="cf-detail-value cf-seat-badge">
                {hasMultiplePassengers
                  ? booking.passengers.map((p) => p.seatNumber).join(', ')
                  : booking.seatNumber}
              </span>
            </div>
            <div className="cf-detail-item">
              <span className="cf-detail-label"><Icon name="armchair" size={14} /> Cabin Class</span>
              <span className="cf-detail-value">{booking.cabinClass}</span>
            </div>
            <div className="cf-detail-item">
              <span className="cf-detail-label">Status</span>
              <span className="cf-detail-value cf-status-badge">{booking.status}</span>
            </div>
            <div className="cf-detail-item">
              <span className="cf-detail-label">Gate</span>
              <span className="cf-detail-value">{booking.gate || 'To be announced'}</span>
            </div>
          </div>
        </div>

        {/* AI Travel Assistant Banners */}
        <div className="cf-ai-addons-grid mt-4">
          <div className="cf-addon-card glass-panel hover-lift">
            <div className="addon-badge blue"><Icon name="map" size={14} /> Make Me a Holiday</div>
            {hasItinerary ? (
              <>
                <h3>Your {booking.toCity} Itinerary is Ready! ✨</h3>
                <p>You've already generated a personalised holiday plan for {booking.toCity}. View or regenerate it anytime.</p>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  id="cf-make-holiday-btn"
                  onClick={() => navigate(`/holiday?bookingId=${booking.id}`)}
                >
                  <Icon name="map" size={15} /> View My Itinerary
                </button>
              </>
            ) : (
              <>
                <h3>Want a full itinerary for {booking.toCity}?</h3>
                <p>Our Gemini AI can create a customized day-by-day vacation itinerary matching your personal travel style.</p>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  id="cf-make-holiday-btn"
                  onClick={() => navigate(`/holiday?bookingId=${booking.id}`)}
                >
                  <Icon name="sparkles" size={15} /> Plan My Holiday Itinerary
                </button>
              </>
            )}
          </div>

          <div className="cf-addon-card glass-panel hover-lift">
            <div className="addon-badge gold"><Icon name="helpCircle" size={14} /> First Flight?</div>
            <h3>Is this your first time flying?</h3>
            <p>Step-by-step airport guide with baggage rules, security tips, and flight-grounded AI answers.</p>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              id="cf-first-trip-btn"
              onClick={() => navigate(`/first-trip?bookingId=${booking.id}`)}
            >
              <Icon name="helpCircle" size={15} /> Open First-Time Flyer Guide
            </button>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="cf-actions mt-4">
          <button
            type="button"
            className="btn btn-primary btn-lg"
            id="cf-view-my-bookings-btn"
            onClick={() => navigate('/bookings')}
          >
            View My Bookings <Icon name="arrowRight" size={16} />
          </button>
          <button
            type="button"
            className="btn btn-secondary btn-lg"
            id="cf-back-home-btn"
            onClick={() => navigate('/')}
          >
            <Icon name="home" size={16} /> Back to Home
          </button>
        </div>
      </div>
    </div>
  );
}

export default ConfirmationPage;
