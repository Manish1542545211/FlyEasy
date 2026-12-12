import { Link } from 'react-router';
import Icon from './icons/Icon.jsx';

/**
 * Boarding pass card. Behaviour parity:
 *   - "Print" calls window.print() from a real user gesture (CSS print rules
 *     rely on `.no-print` / `.stub-actions` staying in place)
 *   - "Cancel" is only rendered when an `onCancel` handler is supplied
 *   - "Details" is only rendered when `showDetailLink` is true
 */
export function BoardingPass({ booking, onCancel, showDetailLink = true }) {
  const isMultiPassenger = booking.totalPassengers > 1;

  return (
    <div className="boarding-pass glass-panel hover-lift animate-fade-in">
      <div className="pass-main">
        <div className="pass-header">
          <div className="pass-brand">
            <Icon name="plane" className="pass-logo" size={18} />
            <span>{(booking.id?.startsWith('ord_') || booking.id?.startsWith('off_') ? 'Air India' : (booking.airline || 'Air India')) ? `${booking.id?.startsWith('ord_') || booking.id?.startsWith('off_') ? 'Air India' : (booking.airline || 'Air India')} • ` : ''}FlyEasy Boarding Pass</span>
          </div>
          <span className="pass-status-badge">{booking.status || 'Confirmed'}</span>
        </div>

        <div className="pass-route">
          <div className="route-point">
            <span className="code-large">{booking.from}</span>
            <span className="city-sub">{booking.fromCity}</span>
          </div>

          <div className="route-flight-path">
            <span className="flight-number-tag">{booking.flightNumber}</span>
            <div className="line-with-plane">
              <div className="dot"></div>
              <div className="dash-line"></div>
              <Icon name="plane" className="path-plane" size={16} />
              <div className="dash-line"></div>
              <div className="dot"></div>
            </div>
            <span className="cabin-tag">{booking.cabinClass}</span>
          </div>

          <div className="route-point text-right">
            <span className="code-large">{booking.to}</span>
            <span className="city-sub">{booking.toCity}</span>
          </div>
        </div>

        <div className="pass-info-grid">
          <div className="info-cell">
            <span className="cell-label">
              <Icon name="user" size={12} /> Passenger
            </span>
            <span className="cell-value">
              {booking.passengerName}
              {isMultiPassenger && (
                <span className="bp-passenger-count"> +{booking.totalPassengers - 1} more</span>
              )}
            </span>
          </div>

          <div className="info-cell">
            <span className="cell-label">
              <Icon name="calendar" size={12} /> Flight Date
            </span>
            <span className="cell-value">{booking.date}</span>
          </div>

          <div className="info-cell">
            <span className="cell-label">Time</span>
            <span className="cell-value">{booking.departureTime}</span>
          </div>

          <div className="info-cell">
            <span className="cell-label">Gate</span>
            <span className="cell-value highlight">{booking.gate || 'Not assigned'}</span>
          </div>

          <div className="info-cell">
            <span className="cell-label">Seat</span>
            <span className="cell-value highlight">{booking.seatNumber || 'Assigned at check-in'}</span>
          </div>

          <div className="info-cell">
            <span className="cell-label">Booking Reference</span>
            <span className="cell-value ref">{booking.bookingReference || booking.id}</span>
          </div>
        </div>
      </div>

      <div className="pass-stub">
        <div className="stub-notch top"></div>
        <div className="stub-notch bottom"></div>

        <div className="stub-content">
          <div className="stub-header">
            <span>BOARDING PASS</span>
          </div>

          <div className="qr-box">
            <Icon name="qrCode" size={64} className="qr-icon" />
            <span className="scan-text">Scan at Gate</span>
          </div>

          <div className="stub-details">
            <div>
              <strong>Seat:</strong> {booking.seatNumber || 'At check-in'}
            </div>
            <div>
              <strong>Gate:</strong> {booking.gate || 'Not assigned'}
            </div>
          </div>

          <div className="stub-actions no-print">
            <button
              type="button"
              className="btn-icon-action print"
              id={`print-bp-${booking.id}`}
              title="Print Boarding Pass"
              onClick={() => window.print()}
            >
              <Icon name="printer" size={16} /> Print
            </button>

            {onCancel && (
              <button
                type="button"
                className="btn-icon-action cancel"
                id={`cancel-bp-${booking.id}`}
                title="Cancel Booking"
                onClick={() => onCancel(booking.id)}
              >
                <Icon name="trash2" size={16} /> Cancel
              </button>
            )}

            {showDetailLink && (
              <Link
                to={`/bookings/${booking.id}`}
                className="btn-icon-action detail"
                id={`detail-bp-${booking.id}`}
                title="View Full Ticket"
              >
                <Icon name="arrowRight" size={16} /> Details
              </Link>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default BoardingPass;
