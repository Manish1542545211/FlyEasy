import { svgIcon } from '../icons.js';
import { navigate } from '../router.js';

export function renderBoardingPass(booking, { onCancel, showDetailLink = true } = {}) {
  const card = document.createElement('div');
  card.className = 'boarding-pass glass-panel hover-lift animate-fade-in';

  card.innerHTML = `
    <div class="pass-main">
      <div class="pass-header">
        <div class="pass-brand">
          ${svgIcon('plane', { className: 'pass-logo', size: 18 })}
          <span>FlyEasy Boarding Pass</span>
        </div>
        <span class="pass-status-badge">
          ${booking.status || 'Confirmed'}
        </span>
      </div>

      <div class="pass-route">
        <div class="route-point">
          <span class="code-large">${booking.from}</span>
          <span class="city-sub">${booking.fromCity}</span>
        </div>

        <div class="route-flight-path">
          <span class="flight-number-tag">${booking.flightNumber}</span>
          <div class="line-with-plane">
            <div class="dot"></div>
            <div class="dash-line"></div>
            ${svgIcon('plane', { className: 'path-plane', size: 16 })}
            <div class="dash-line"></div>
            <div class="dot"></div>
          </div>
          <span class="cabin-tag">${booking.cabinClass}</span>
        </div>

        <div class="route-point text-right">
          <span class="code-large">${booking.to}</span>
          <span class="city-sub">${booking.toCity}</span>
        </div>
      </div>

      <div class="pass-info-grid">
        <div class="info-cell">
          <span class="cell-label">${svgIcon('user', { size: 12 })} Passenger</span>
          <span class="cell-value">
            ${booking.passengerName}
            ${booking.totalPassengers > 1 ? `<span class="bp-passenger-count"> +${booking.totalPassengers - 1} more</span>` : ''}
          </span>
        </div>

        <div class="info-cell">
          <span class="cell-label">${svgIcon('calendar', { size: 12 })} Flight Date</span>
          <span class="cell-value">${booking.date}</span>
        </div>

        <div class="info-cell">
          <span class="cell-label">Time</span>
          <span class="cell-value">${booking.departureTime}</span>
        </div>

        <div class="info-cell">
          <span class="cell-label">Gate</span>
          <span class="cell-value highlight">${booking.gate || 'B12'}</span>
        </div>

        <div class="info-cell">
          <span class="cell-label">Seat</span>
          <span class="cell-value highlight">${booking.seatNumber || '14B'}</span>
        </div>

        <div class="info-cell">
          <span class="cell-label">Booking Reference</span>
          <span class="cell-value ref">${booking.id}</span>
        </div>
      </div>
    </div>

    <div class="pass-stub">
      <div class="stub-notch top"></div>
      <div class="stub-notch bottom"></div>

      <div class="stub-content">
        <div class="stub-header">
          <span>BOARDING PASS</span>
        </div>

        <div class="qr-box">
          ${svgIcon('qrCode', { size: 64, className: 'qr-icon' })}
          <span class="scan-text">Scan at Gate</span>
        </div>

        <div class="stub-details">
          <div>
            <strong>Seat:</strong> ${booking.seatNumber || '14B'}
          </div>
          <div>
            <strong>Gate:</strong> ${booking.gate || 'B12'}
          </div>
        </div>

        <div class="stub-actions no-print">
          <button
            type="button"
            class="btn-icon-action print"
            id="print-bp-${booking.id}"
            title="Print Boarding Pass"
          >
            ${svgIcon('printer', { size: 16 })} Print
          </button>

          ${onCancel ? `
            <button
              type="button"
              class="btn-icon-action cancel"
              id="cancel-bp-${booking.id}"
              title="Cancel Booking"
            >
              ${svgIcon('trash2', { size: 16 })} Cancel
            </button>
          ` : ''}

          ${showDetailLink ? `
            <a
              href="/bookings/${booking.id}"
              class="btn-icon-action detail"
              id="detail-bp-${booking.id}"
              title="View Full Ticket"
            >
              ${svgIcon('arrowRight', { size: 16 })} Details
            </a>
          ` : ''}
        </div>
      </div>
    </div>
  `;

  card.querySelector(`#print-bp-${booking.id}`).onclick = () => window.print();

  const cancelBtn = card.querySelector(`#cancel-bp-${booking.id}`);
  if (cancelBtn && onCancel) {
    cancelBtn.onclick = () => onCancel(booking.id);
  }

  const detailLink = card.querySelector(`#detail-bp-${booking.id}`);
  if (detailLink) {
    detailLink.onclick = (e) => {
      e.preventDefault();
      navigate(`/bookings/${booking.id}`);
    };
  }

  return card;
}
