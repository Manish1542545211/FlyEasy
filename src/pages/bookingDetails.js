// Booking Details Page Module
import { getBookingById, cancelBooking } from '../state/bookings.js';
import { renderBoardingPass } from '../components/boardingPass.js';
import { svgIcon } from '../icons.js';
import { navigate } from '../router.js';

export function renderBookingDetailsPage(container, { params }) {
  const bookingId = params.id;
  const booking = getBookingById(bookingId);

  // Guard: booking not found
  if (!booking) {
    container.innerHTML = `
      <div class="container py-5 text-center">
        <div class="glass-panel p-5 max-w-md mx-auto">
          <h2>Reservation Not Found</h2>
          <p>No booking matches ticket ID <code>${bookingId}</code>.</p>
          <button type="button" class="btn btn-primary mt-3" id="bd-not-found-back-btn">
            ${svgIcon('arrowLeft', { size: 16 })} Back to My Bookings
          </button>
        </div>
      </div>
    `;
    const backBtn = container.querySelector('#bd-not-found-back-btn');
    if (backBtn) backBtn.onclick = () => navigate('/bookings');
    return;
  }

  const handleCancel = (idToCancel) => {
    if (window.confirm('Are you sure you want to cancel this flight reservation?')) {
      cancelBooking(idToCancel);
      navigate('/bookings');
    }
  };

  container.innerHTML = `
    <div class="booking-details-page animate-fade-in">
      <div class="details-container">
        <div class="details-nav-bar">
          <button type="button" class="btn btn-secondary btn-sm" id="bd-back-to-all-btn">
            ${svgIcon('arrowLeft', { size: 16 })} Back to All Bookings
          </button>

          <span class="reference-tag">Ticket ID: ${booking.id}</span>
        </div>

        <!-- Boarding Pass Component Mount -->
        <div id="bd-boarding-pass-mount"></div>

        <!-- All Passengers Section (for group bookings) -->
        ${booking.passengers && booking.passengers.length > 1 ? `
          <div class="bd-passengers-card glass-panel">
            <h3 class="bd-passengers-title">
              ${svgIcon('users', { size: 18 })} All Passengers (${booking.passengers.length})
            </h3>
            <div class="bd-passengers-list">
              ${booking.passengers.map((p, i) => `
                <div class="bd-passenger-item">
                  <div class="bd-passenger-name">
                    <strong>Passenger ${i + 1}:</strong> ${p.fullName}
                  </div>
                  <div class="bd-passenger-meta">
                    <span>${svgIcon('armchair', { size: 13 })} Seat ${p.seatNumber}</span>
                    <span>Age: ${p.age} • ${p.gender}</span>
                  </div>
                </div>
              `).join('')}
            </div>
          </div>
        ` : ''}

        <!-- Smart Travel Assistants Bar -->
        <div class="bd-assistants-bar glass-panel mb-4">
          <div class="bd-assistants-header">
            <h4>${svgIcon('sparkles', { size: 16 })} Smart Travel Assistance for this Flight:</h4>
          </div>
          <div class="bd-assistants-btns">
            <button type="button" class="btn btn-secondary btn-sm" id="bd-holiday-btn">
              ${svgIcon('map', { size: 15 })} Plan Holiday Itinerary for ${booking.toCity}
            </button>
            <button type="button" class="btn btn-secondary btn-sm" id="bd-first-trip-btn">
              ${svgIcon('helpCircle', { size: 15 })} First-Time Flyer Guide
            </button>
            <button type="button" class="btn btn-ghost btn-sm text-amber" id="bd-chaos-btn">
              ${svgIcon('alertTriangle', { size: 15 })} Flight Disruption Help (Chaos Mode)
            </button>
          </div>
        </div>

        <!-- Itinerary & Amenities Grid -->
        <div class="amenities-grid">
          <div class="amenity-card glass-panel">
            <div class="amenity-header">
              ${svgIcon('luggage', { className: 'icon-blue', size: 20 })}
              <h3>Baggage Allowance</h3>
            </div>
            <ul>
              <li>1x Cabin Bag (up to 10kg)</li>
              <li>2x Checked Bags (up to 23kg each)</li>
              <li>Free Personal Item (Laptop/Handbag)</li>
            </ul>
          </div>

          <div class="amenity-card glass-panel">
            <div class="amenity-header">
              ${svgIcon('clock', { className: 'icon-gold', size: 20 })}
              <h3>Boarding Schedule</h3>
            </div>
            <ul>
              <li>Check-in Desk Closes: 45 min before departure</li>
              <li>Gate Boarding Begins: 30 min before departure</li>
              <li>Gate Closes: 15 min before departure</li>
            </ul>
          </div>

          <div class="amenity-card glass-panel">
            <div class="amenity-header">
              ${svgIcon('shieldAlert', { className: 'icon-green', size: 20 })}
              <h3>Travel Assurance</h3>
            </div>
            <ul>
              <li>Instant Gate Change Mobile Alerts</li>
              <li>Flight Delay Refund Protection</li>
              <li>Complimentary In-flight Refreshments</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  `;

  const backBtn = container.querySelector('#bd-back-to-all-btn');
  if (backBtn) backBtn.onclick = () => navigate('/bookings');

  const holidayBtn = container.querySelector('#bd-holiday-btn');
  if (holidayBtn) holidayBtn.onclick = () => navigate(`/holiday?bookingId=${booking.id}`);

  const firstTripBtn = container.querySelector('#bd-first-trip-btn');
  if (firstTripBtn) firstTripBtn.onclick = () => navigate(`/first-trip?bookingId=${booking.id}`);

  const chaosBtn = container.querySelector('#bd-chaos-btn');
  if (chaosBtn) chaosBtn.onclick = () => navigate(`/chaos?flightId=${booking.flightId || ''}`);

  const bpMount = container.querySelector('#bd-boarding-pass-mount');
  if (bpMount) {
    const bp = renderBoardingPass(booking, {
      onCancel: handleCancel,
      showDetailLink: false,
    });
    bpMount.appendChild(bp);
  }
}
