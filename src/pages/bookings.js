// My Bookings Page Module
import { getBookings, cancelBooking } from '../state/bookings.js';
import { renderBoardingPass } from '../components/boardingPass.js';
import { svgIcon } from '../icons.js';
import { navigate } from '../router.js';

export function renderBookingsPage(container) {
  function handleCancel(bookingId) {
    if (window.confirm('Are you sure you want to cancel this flight reservation?')) {
      cancelBooking(bookingId);
      render();
    }
  }

  function render() {
    const bookings = getBookings();

    container.innerHTML = `
      <div class="my-bookings-page animate-fade-in">
        <div class="page-banner glass-panel">
          <div class="banner-container">
            <div class="banner-text">
              <span class="kicker">Passenger Dashboard</span>
              <h1>My Flight Bookings</h1>
              <p>View, print, and manage all your confirmed electronic boarding passes</p>
            </div>
          </div>
        </div>

        <div class="bookings-container">
          <div class="bookings-header-flex">
            <div class="summary-badge-wrap">
              ${svgIcon('bookmark', { className: 'badge-icon', size: 20 })}
              <span>Active Reservations: <strong>${bookings.length}</strong></span>
            </div>

            <button type="button" class="btn btn-primary" id="book-new-flight-top-btn">
              ${svgIcon('plusCircle', { size: 16 })} Book New Flight
            </button>
          </div>

          <div id="bookings-cards-mount"></div>
        </div>
      </div>
    `;

    const topBookBtn = container.querySelector('#book-new-flight-top-btn');
    if (topBookBtn) topBookBtn.onclick = () => navigate('/book');

    const cardsMount = container.querySelector('#bookings-cards-mount');

    if (bookings.length > 0) {
      const grid = document.createElement('div');
      grid.className = 'boarding-passes-grid';
      bookings.forEach((booking) => {
        const bp = renderBoardingPass(booking, {
          onCancel: handleCancel,
          showDetailLink: true,
        });
        grid.appendChild(bp);
      });
      cardsMount.appendChild(grid);
    } else {
      cardsMount.innerHTML = `
        <div class="empty-bookings-card glass-panel text-center">
          <div class="empty-icon-wrap">
            ${svgIcon('plane', { className: 'empty-plane', size: 48 })}
          </div>
          <h2>No Active Flight Bookings Found</h2>
          <p>You haven't reserved any flights yet. Ready to embark on your next adventure?</p>
          <button type="button" class="btn btn-primary btn-lg mt-4" id="empty-book-first-btn">
            ${svgIcon('plane', { size: 18 })} Book Your First Flight Now
          </button>
        </div>
      `;
      const firstBookBtn = cardsMount.querySelector('#empty-book-first-btn');
      if (firstBookBtn) firstBookBtn.onclick = () => navigate('/book');
    }
  }

  render();
}
