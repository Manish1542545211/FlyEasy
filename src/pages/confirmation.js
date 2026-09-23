// Booking Confirmation Page Module
import { getBookingById } from '../state/bookings.js';
import { svgIcon } from '../icons.js';
import { navigate } from '../router.js';

// Check holiday itinerary cache
function hasHolidayItinerary(bookingId) {
  try {
    const raw = localStorage.getItem('flyeasy_holiday_cache');
    if (!raw) return false;
    const cache = JSON.parse(raw);
    return !!cache[bookingId];
  } catch { return false; }
}

export function renderConfirmationPage(container, { params }) {
  const bookingId = params.id;
  const booking = getBookingById(bookingId);

  // Guard: booking not found
  if (!booking) {
    container.innerHTML = `
      <div class="confirmation-page animate-fade-in">
        <div class="fd-not-found glass-panel">
          ${svgIcon('plane', { size: 48 })}
          <h2>Booking Not Found</h2>
          <p>
            No booking was found with ID <code>${bookingId}</code>. It may have been cancelled or the link may be incorrect.
          </p>
          <div class="cf-not-found-actions">
            <button type="button" class="btn btn-primary" id="cf-view-bookings-btn">
              View My Bookings
            </button>
            <button type="button" class="btn btn-secondary" id="cf-go-home-btn">
              ${svgIcon('home', { size: 16 })} Go Home
            </button>
          </div>
        </div>
      </div>
    `;

    const viewBtn = container.querySelector('#cf-view-bookings-btn');
    if (viewBtn) viewBtn.onclick = () => navigate('/bookings');

    const homeBtn = container.querySelector('#cf-go-home-btn');
    if (homeBtn) homeBtn.onclick = () => navigate('/');
    return;
  }

  const hasMultiplePassengers = booking.passengers && booking.passengers.length > 1;

  container.innerHTML = `
    <div class="confirmation-page animate-fade-in">
      <div class="cf-container">
        <!-- Success Header -->
        <div class="cf-success-header glass-panel">
          <div class="cf-success-icon">
            ${svgIcon('checkCircle2', { size: 56 })}
          </div>
          <h1 class="cf-success-title">Booking Confirmed!</h1>
          <p class="cf-success-subtitle">
            Your flight has been successfully booked. Here are your booking details.
          </p>
        </div>

        <!-- Booking Details Card -->
        <div class="cf-details-card glass-panel">
          <h2 class="cf-section-title">Booking Information</h2>

          <div class="cf-details-grid">
            <div class="cf-detail-item">
              <span class="cf-detail-label">${svgIcon('tag', { size: 14 })} Booking ID</span>
              <span class="cf-detail-value cf-booking-id">${booking.id}</span>
            </div>

            ${!hasMultiplePassengers ? `
              <div class="cf-detail-item">
                <span class="cf-detail-label">${svgIcon('user', { size: 14 })} Passenger Name</span>
                <span class="cf-detail-value">${booking.passengerName}</span>
              </div>

              <div class="cf-detail-item">
                <span class="cf-detail-label">${svgIcon('mail', { size: 14 })} Email</span>
                <span class="cf-detail-value">${booking.passengerEmail}</span>
              </div>

              <div class="cf-detail-item">
                <span class="cf-detail-label">${svgIcon('phone', { size: 14 })} Phone</span>
                <span class="cf-detail-value">${booking.passengerPhone}</span>
              </div>
            ` : `
              <div class="cf-detail-item">
                <span class="cf-detail-label">${svgIcon('users', { size: 14 })} Total Passengers</span>
                <span class="cf-detail-value">${booking.passengers.length}</span>
              </div>
            `}
          </div>
        </div>

        <!-- Multi-Passenger List -->
        ${hasMultiplePassengers ? `
          <div class="cf-details-card glass-panel">
            <h2 class="cf-section-title">Passenger Details</h2>
            <div class="cf-passengers-list">
              ${booking.passengers.map((p, i) => `
                <div class="cf-passenger-item">
                  <div class="cf-passenger-header">
                    <span class="cf-passenger-num">
                      ${svgIcon('user', { size: 14 })} Passenger ${i + 1}
                    </span>
                    <span class="cf-passenger-seat">
                      ${svgIcon('armchair', { size: 14 })} Seat ${p.seatNumber}
                    </span>
                  </div>
                  <div class="cf-passenger-info">
                    <span><strong>Name:</strong> ${p.fullName}</span>
                    <span><strong>Age:</strong> ${p.age} • <strong>Gender:</strong> ${p.gender}</span>
                    <span>${svgIcon('mail', { size: 12 })} ${p.email}</span>
                    <span>${svgIcon('phone', { size: 12 })} ${p.phone}</span>
                  </div>
                </div>
              `).join('')}
            </div>
          </div>
        ` : ''}

        <!-- Flight Details Card -->
        <div class="cf-details-card glass-panel">
          <h2 class="cf-section-title">Flight Details</h2>

          <div class="cf-details-grid">
            <div class="cf-detail-item">
              <span class="cf-detail-label">${svgIcon('plane', { size: 14 })} Airline</span>
              <span class="cf-detail-value">${booking.airline}</span>
            </div>

            <div class="cf-detail-item">
              <span class="cf-detail-label">${svgIcon('plane', { size: 14 })} Flight Number</span>
              <span class="cf-detail-value">${booking.flightNumber}</span>
            </div>

            <div class="cf-detail-item">
              <span class="cf-detail-label">${svgIcon('mapPin', { size: 14 })} From → To</span>
              <span class="cf-detail-value">
                ${booking.fromCity} (${booking.from}) → ${booking.toCity} (${booking.to})
              </span>
            </div>

            <div class="cf-detail-item">
              <span class="cf-detail-label">${svgIcon('calendar', { size: 14 })} Travel Date</span>
              <span class="cf-detail-value">${booking.date || 'N/A'}</span>
            </div>

            <div class="cf-detail-item">
              <span class="cf-detail-label">${svgIcon('armchair', { size: 14 })} Seat${hasMultiplePassengers ? 's' : ''}</span>
              <span class="cf-detail-value cf-seat-badge">
                ${hasMultiplePassengers
                  ? booking.passengers.map((p) => p.seatNumber).join(', ')
                  : booking.seatNumber
                }
              </span>
            </div>

            <div class="cf-detail-item">
              <span class="cf-detail-label">${svgIcon('armchair', { size: 14 })} Cabin Class</span>
              <span class="cf-detail-value">${booking.cabinClass}</span>
            </div>

            <div class="cf-detail-item">
              <span class="cf-detail-label">Status</span>
              <span class="cf-detail-value cf-status-badge">${booking.status}</span>
            </div>

            <div class="cf-detail-item">
              <span class="cf-detail-label">Gate</span>
              <span class="cf-detail-value">${booking.gate || 'To be announced'}</span>
            </div>
          </div>
        </div>

        <!-- AI Travel Assistant Banners -->
        <div class="cf-ai-addons-grid mt-4">
          <div class="cf-addon-card glass-panel hover-lift">
            <div class="addon-badge blue">${svgIcon('map', { size: 14 })} Make Me a Holiday</div>
            ${hasHolidayItinerary(booking.id) ? `
              <h3>Your ${booking.toCity} Itinerary is Ready! ✨</h3>
              <p>You've already generated a personalised holiday plan for ${booking.toCity}. View or regenerate it anytime.</p>
              <button type="button" class="btn btn-secondary btn-sm" id="cf-make-holiday-btn">
                ${svgIcon('map', { size: 15 })} View My Itinerary
              </button>
            ` : `
              <h3>Want a full itinerary for ${booking.toCity}?</h3>
              <p>Our Gemini AI can create a customized day-by-day vacation itinerary matching your personal travel style.</p>
              <button type="button" class="btn btn-primary btn-sm" id="cf-make-holiday-btn">
                ${svgIcon('sparkles', { size: 15 })} Plan My Holiday Itinerary
              </button>
            `}
          </div>

          <div class="cf-addon-card glass-panel hover-lift">
            <div class="addon-badge gold">${svgIcon('helpCircle', { size: 14 })} First Flight?</div>
            <h3>Is this your first time flying?</h3>
            <p>Step-by-step airport guide with baggage rules, security tips, and flight-grounded AI answers.</p>
            <button type="button" class="btn btn-secondary btn-sm" id="cf-first-trip-btn">
              ${svgIcon('helpCircle', { size: 15 })} Open First-Time Flyer Guide
            </button>
          </div>
        </div>

        <!-- Action Buttons -->
        <div class="cf-actions mt-4">
          <button
            type="button"
            class="btn btn-primary btn-lg"
            id="cf-view-my-bookings-btn"
          >
            View My Bookings ${svgIcon('arrowRight', { size: 16 })}
          </button>
          <button
            type="button"
            class="btn btn-secondary btn-lg"
            id="cf-back-home-btn"
          >
            ${svgIcon('home', { size: 16 })} Back to Home
          </button>
        </div>
      </div>
    </div>
  `;

  const makeHolidayBtn = container.querySelector('#cf-make-holiday-btn');
  if (makeHolidayBtn) {
    makeHolidayBtn.onclick = () => navigate(`/holiday?bookingId=${booking.id}`);
  }

  const firstTripBtn = container.querySelector('#cf-first-trip-btn');
  if (firstTripBtn) {
    firstTripBtn.onclick = () => navigate(`/first-trip?bookingId=${booking.id}`);
  }

  const viewMyBookingsBtn = container.querySelector('#cf-view-my-bookings-btn');
  if (viewMyBookingsBtn) viewMyBookingsBtn.onclick = () => navigate('/bookings');

  const backHomeBtn = container.querySelector('#cf-back-home-btn');
  if (backHomeBtn) backHomeBtn.onclick = () => navigate('/');
}
