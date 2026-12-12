import { useState, useEffect, useRef } from 'react';
import { useNavigate, useParams } from 'react-router';
import Icon from '../components/icons/Icon.jsx';
import BoardingPass from '../components/BoardingPass.jsx';
import { useBookings } from '../context/BookingsContext.jsx';
import { useUi } from '../context/UiContext.jsx';
import {
  getFlightOrder,
  createFlightCancellationQuote,
  confirmFlightCancellation,
} from '../services/flightsService.js';

export function BookingDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { getBookingById, cancelBooking, updateBooking } = useBookings();
  const { confirm } = useUi();
  const [syncError, setSyncError] = useState(null);
  const [isSyncing, setIsSyncing] = useState(false);
  const [cancellationQuote, setCancellationQuote] = useState(null);
  const [quoteLoading, setQuoteLoading] = useState(false);
  const [isConfirmingCancel, setIsConfirmingCancel] = useState(false);
  const [cancelError, setCancelError] = useState(null);
  const [cancelSuccess, setCancelSuccess] = useState(null);
  const didSync = useRef(false);

  const booking = getBookingById(id);

  // Synchronize Duffel test orders on page load
  useEffect(() => {
    if (didSync.current) return;
    if (!booking?.isDuffelTestOrder || !booking?.duffelOrderId) return;
    if (!booking.duffelOrderId.startsWith('ord_')) return;

    didSync.current = true;
    setIsSyncing(true);
    setSyncError(null);

    getFlightOrder(booking.duffelOrderId)
      .then((res) => {
        if (!res.success || !res.order) {
          setSyncError(res.message || 'Unable to sync with Duffel.');
          return;
        }
        const order = res.order;
        const fields = {};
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
        updateBooking(booking.id, fields);
      })
      .catch(() => {
        setSyncError('Network error while syncing order status.');
      })
      .finally(() => {
        setIsSyncing(false);
      });
  }, [booking?.id, booking?.isDuffelTestOrder, booking?.duffelOrderId, updateBooking]);

  async function requestCancellationQuote() {
    setQuoteLoading(true);
    setCancelError(null);
    try {
      const res = await createFlightCancellationQuote(booking.duffelOrderId);
      if (!res.success || !res.quote) {
        setCancelError(res.message || 'Unable to retrieve cancellation quote.');
        return;
      }
      setCancellationQuote(res.quote);
    } catch {
      setCancelError('Network error while requesting cancellation quote.');
    } finally {
      setQuoteLoading(false);
    }
  }

  async function executeCancellation(cancellationId) {
    if (!cancellationQuote || !cancellationId) return;

    if (cancellationQuote.expiresAt && new Date(cancellationQuote.expiresAt) <= new Date()) {
      setCancelError('This cancellation quote has expired. Please request a fresh quote.');
      return;
    }

    setIsConfirmingCancel(true);
    setCancelError(null);

    try {
      const res = await confirmFlightCancellation(cancellationId);
      if (!res.success) {
        setCancelError(res.message || 'Failed to confirm cancellation with the flight service.');
        setIsConfirmingCancel(false);
        return;
      }

      setCancellationQuote(null);
      setCancelSuccess(
        `Reservation cancelled successfully. Refund of ${res.cancellation?.refundAmount || ''} ${res.cancellation?.refundCurrency || ''} issued to ${res.cancellation?.refundTo?.replace(/_/g, ' ') || 'payment method'}.`
      );

      // Re-retrieve updated order from Duffel
      const orderRes = await getFlightOrder(booking.duffelOrderId);
      if (orderRes.success && orderRes.order) {
        const order = orderRes.order;
        const fields = {
          status: 'Cancelled',
          providerStatus: order.providerStatus || 'cancelled',
          canCancel: false,
          availableActions: order.availableActions || [],
          cancelledAt: order.cancelledAt || res.cancellation?.confirmedAt || new Date().toISOString(),
          lastSyncedAt: new Date().toISOString(),
        };
        updateBooking(booking.id, fields);
      } else {
        updateBooking(booking.id, {
          status: 'Cancelled',
          providerStatus: 'cancelled',
          canCancel: false,
          cancelledAt: res.cancellation?.confirmedAt || new Date().toISOString(),
          lastSyncedAt: new Date().toISOString(),
        });
      }
    } catch {
      setCancelError('Network error occurred while confirming cancellation. Booking remains active.');
    } finally {
      setIsConfirmingCancel(false);
    }
  }

  async function handleCancel(bookingId) {
    if (booking?.isDuffelTestOrder) {
      if (!booking.canCancel || booking.status === 'Cancelled') {
        await confirm({
          title: 'Duffel Order Cancellation',
          message:
            'Direct online cancellation for Duffel test orders is not supported in this phase. Your booking remains active and unchanged.',
          confirmLabel: 'Understood',
          cancelLabel: '',
        });
        return;
      }
      await requestCancellationQuote();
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
      navigate('/bookings');
    }
  }

  const isQuoteExpired = cancellationQuote?.expiresAt
    ? new Date(cancellationQuote.expiresAt) <= new Date()
    : false;

  if (!booking) {
    return (
      <div className="container py-5 text-center">
        <div className="glass-panel p-5 max-w-md mx-auto">
          <h2>Reservation Not Found</h2>
          <p>No booking matches ticket ID <code>{id}</code>.</p>
          <button
            type="button"
            className="btn btn-primary mt-3"
            id="bd-not-found-back-btn"
            onClick={() => navigate('/bookings')}
          >
            <Icon name="arrowLeft" size={16} /> Back to My Bookings
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="booking-details-page animate-fade-in">
      <div className="details-container">
        <div className="details-nav-bar">
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            id="bd-back-to-all-btn"
            onClick={() => navigate('/bookings')}
          >
            <Icon name="arrowLeft" size={16} /> Back to All Bookings
          </button>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            <span className="reference-tag">
              {booking.bookingReference
                ? `Booking Reference: ${booking.bookingReference}`
                : `Ticket ID: ${booking.id}`}
            </span>
            {booking.duffelOrderId && (
              <span className="reference-tag">
                Duffel Order ID: {booking.duffelOrderId}
              </span>
            )}
          </div>
        </div>

        {/* Cancel Success Notification */}
        {cancelSuccess && (
          <div style={{ background: 'rgba(34, 197, 94, 0.12)', border: '1px solid rgba(34, 197, 94, 0.3)', color: '#16a34a', padding: '12px 16px', borderRadius: '10px', marginBottom: '14px', fontSize: '0.9rem', fontWeight: 500, display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Icon name="checkCircle" size={18} />
            <span>{cancelSuccess}</span>
          </div>
        )}

        {/* Cancel Error Notification */}
        {cancelError && !cancellationQuote && (
          <div style={{ background: 'rgba(239, 68, 68, 0.1)', border: '1px solid rgba(239, 68, 68, 0.3)', color: '#ef4444', padding: '12px 16px', borderRadius: '10px', marginBottom: '14px', fontSize: '0.9rem', fontWeight: 500, display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Icon name="alertTriangle" size={18} />
            <span>{cancelError}</span>
          </div>
        )}

        {/* Duffel Sync & Cancellation Status */}
        {booking.isDuffelTestOrder && (
          <div style={{ display: 'flex', gap: '8px', alignItems: 'center', marginBottom: '12px', flexWrap: 'wrap' }}>
            {isSyncing && (
              <span className="status-badge" style={{ background: 'rgba(37, 99, 235, 0.12)', color: '#2563eb', padding: '4px 10px', borderRadius: '20px', fontSize: '0.78rem', fontWeight: 600 }}>
                <Icon name="loader" size={12} /> Syncing with Duffel…
              </span>
            )}
            {quoteLoading && (
              <span className="status-badge" style={{ background: 'rgba(234, 179, 8, 0.12)', color: '#b45309', padding: '4px 10px', borderRadius: '20px', fontSize: '0.78rem', fontWeight: 600 }}>
                <Icon name="loader" size={12} /> Fetching cancellation quote…
              </span>
            )}
            {syncError && (
              <span className="status-badge" style={{ background: 'rgba(239, 68, 68, 0.1)', color: '#ef4444', padding: '4px 10px', borderRadius: '20px', fontSize: '0.78rem', fontWeight: 600 }}>
                {syncError}
              </span>
            )}
            {booking.lastSyncedAt && !isSyncing && !syncError && (
              <span className="status-badge" style={{ background: 'rgba(34, 197, 94, 0.1)', color: '#16a34a', padding: '4px 10px', borderRadius: '20px', fontSize: '0.78rem', fontWeight: 500 }}>
                ✓ Synced {new Date(booking.lastSyncedAt).toLocaleTimeString()}
              </span>
            )}
            {!isSyncing && !syncError && booking.status !== 'Cancelled' && booking.canCancel === true && (
              <span className="status-badge" style={{ background: 'rgba(59, 130, 246, 0.1)', color: '#2563eb', padding: '4px 10px', borderRadius: '20px', fontSize: '0.78rem', fontWeight: 500 }}>
                Cancellation Available
              </span>
            )}
            {!isSyncing && !syncError && booking.status !== 'Cancelled' && booking.canCancel === false && (
              <span className="status-badge" style={{ background: 'rgba(107, 114, 128, 0.1)', color: '#4b5563', padding: '4px 10px', borderRadius: '20px', fontSize: '0.78rem', fontWeight: 500 }}>
                Non-cancellable
              </span>
            )}
            {booking.status === 'Cancelled' && (
              <span className="status-badge" style={{ background: 'rgba(239, 68, 68, 0.1)', color: '#ef4444', padding: '4px 10px', borderRadius: '20px', fontSize: '0.78rem', fontWeight: 600 }}>
                Cancelled {booking.cancelledAt ? `(${new Date(booking.cancelledAt).toLocaleDateString()})` : ''}
              </span>
            )}
          </div>
        )}

        {/* Cancellation Quote Review Modal */}
        {cancellationQuote && (
          <div className="modal-overlay animate-fade-in" onClick={() => !isConfirmingCancel && setCancellationQuote(null)}>
            <div
              className="modal-dialog glass-panel animate-scale-up confirm-dialog"
              style={{ maxWidth: '500px' }}
              role="dialog"
              aria-modal="true"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="modal-header">
                <div className="modal-title-wrap">
                  <div className="modal-icon-badge" style={{ background: 'rgba(239, 68, 68, 0.12)', color: '#ef4444' }}>
                    <Icon name="alertTriangle" size={20} />
                  </div>
                  <div>
                    <h2 className="modal-title">Review Flight Cancellation</h2>
                    <p className="modal-subtitle">Review refund terms before confirming cancellation.</p>
                  </div>
                </div>
              </div>

              <div className="modal-body" style={{ padding: '16px 24px' }}>
                <div style={{ background: 'rgba(0, 0, 0, 0.2)', border: '1px solid rgba(255, 255, 255, 0.08)', borderRadius: '10px', padding: '14px 18px', marginBottom: '14px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                    <span style={{ color: 'var(--text-muted, #94a3b8)', fontSize: '0.85rem' }}>Refund Amount:</span>
                    <span style={{ fontWeight: 700, fontSize: '1.2rem', color: '#16a34a' }}>
                      {cancellationQuote.refundAmount} {cancellationQuote.refundCurrency}
                    </span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                    <span style={{ color: 'var(--text-muted, #94a3b8)', fontSize: '0.85rem' }}>Refund Destination:</span>
                    <span style={{ fontWeight: 600, fontSize: '0.88rem', textTransform: 'capitalize' }}>
                      {cancellationQuote.refundTo?.replace(/_/g, ' ') || 'Original payment'}
                    </span>
                  </div>
                  {cancellationQuote.expiresAt && (
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ color: 'var(--text-muted, #94a3b8)', fontSize: '0.85rem' }}>Quote Expires At:</span>
                      <span style={{ fontSize: '0.85rem', color: isQuoteExpired ? '#ef4444' : 'var(--text-muted, #94a3b8)' }}>
                        {new Date(cancellationQuote.expiresAt).toLocaleTimeString()}
                      </span>
                    </div>
                  )}
                </div>

                {isQuoteExpired ? (
                  <div style={{ background: 'rgba(239, 68, 68, 0.1)', color: '#ef4444', padding: '10px 14px', borderRadius: '8px', fontSize: '0.85rem', marginBottom: '10px' }}>
                    This cancellation quote has expired. Please request a fresh quote to continue.
                  </div>
                ) : (
                  <p style={{ fontSize: '0.82rem', color: 'var(--text-muted, #94a3b8)', margin: 0, lineHeight: 1.5 }}>
                    ⚠️ This action will immediately cancel your reservation with the airline. This operation cannot be reversed.
                  </p>
                )}

                {cancelError && (
                  <div style={{ background: 'rgba(239, 68, 68, 0.1)', color: '#ef4444', padding: '10px 14px', borderRadius: '8px', fontSize: '0.85rem', marginTop: '12px' }}>
                    {cancelError}
                  </div>
                )}
              </div>

              <div className="modal-footer">
                <div className="modal-actions" style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    disabled={isConfirmingCancel}
                    onClick={() => {
                      setCancellationQuote(null);
                      setCancelError(null);
                    }}
                  >
                    Keep Booking
                  </button>
                  {isQuoteExpired ? (
                    <button
                      type="button"
                      className="btn btn-primary"
                      disabled={quoteLoading}
                      onClick={() => requestCancellationQuote()}
                    >
                      Request Fresh Quote
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="btn btn-danger"
                      id="confirm-cancellation-btn"
                      disabled={isConfirmingCancel}
                      onClick={() => executeCancellation(cancellationQuote.id)}
                    >
                      {isConfirmingCancel ? 'Cancelling with Airline…' : 'Confirm Cancellation'}
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Boarding Pass */}
        <BoardingPass
          booking={booking}
          onCancel={booking.status === 'Cancelled' ? undefined : handleCancel}
          showDetailLink={false}
        />

        {/* All Passengers (group bookings) */}
        {booking.passengers && booking.passengers.length > 1 && (
          <div className="bd-passengers-card glass-panel">
            <h3 className="bd-passengers-title">
              <Icon name="users" size={18} /> All Passengers ({booking.passengers.length})
            </h3>
            <div className="bd-passengers-list">
              {booking.passengers.map((p, i) => (
                <div key={i} className="bd-passenger-item">
                  <div className="bd-passenger-name">
                    <strong>Passenger {i + 1}:</strong> {p.fullName}
                  </div>
                  <div className="bd-passenger-meta">
                    <span><Icon name="armchair" size={13} /> Seat {p.seatNumber}</span>
                    <span>Age: {p.age} &bull; {p.gender}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Smart Travel Assistants Bar */}
        <div className="bd-assistants-bar glass-panel mb-4">
          <div className="bd-assistants-header">
            <h4><Icon name="sparkles" size={16} /> Smart Travel Assistance for this Flight:</h4>
          </div>
          <div className="bd-assistants-btns">
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              id="bd-holiday-btn"
              onClick={() => navigate(`/holiday?bookingId=${booking.id}`)}
            >
              <Icon name="map" size={15} /> Plan Holiday Itinerary for {booking.toCity}
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              id="bd-first-trip-btn"
              onClick={() => navigate(`/first-trip?bookingId=${booking.id}`)}
            >
              <Icon name="helpCircle" size={15} /> First-Time Flyer Guide
            </button>
            <button
              type="button"
              className="btn btn-ghost btn-sm text-amber"
              id="bd-chaos-btn"
              onClick={() => navigate(`/chaos?flightId=${booking.flightId || ''}`)}
            >
              <Icon name="alertTriangle" size={15} /> Flight Disruption Help (Chaos Mode)
            </button>
          </div>
        </div>

        {/* Itinerary & Amenities Grid */}
        <div className="amenities-grid">
          <div className="amenity-card glass-panel">
            <div className="amenity-header">
              <Icon name="luggage" className="icon-blue" size={20} />
              <h3>Baggage Allowance</h3>
            </div>
            <ul>
              <li>1x Cabin Bag (up to 10kg)</li>
              <li>2x Checked Bags (up to 23kg each)</li>
              <li>Free Personal Item (Laptop/Handbag)</li>
            </ul>
          </div>

          <div className="amenity-card glass-panel">
            <div className="amenity-header">
              <Icon name="clock" className="icon-gold" size={20} />
              <h3>Boarding Schedule</h3>
            </div>
            <ul>
              <li>Check-in Desk Closes: 45 min before departure</li>
              <li>Gate Boarding Begins: 30 min before departure</li>
              <li>Gate Closes: 15 min before departure</li>
            </ul>
          </div>

          <div className="amenity-card glass-panel">
            <div className="amenity-header">
              <Icon name="shieldAlert" className="icon-green" size={20} />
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
  );
}

export default BookingDetailsPage;
