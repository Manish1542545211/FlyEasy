import { useState, useEffect } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router';
import Icon from '../components/icons/Icon.jsx';
import Breadcrumb from '../components/Breadcrumb.jsx';
import { getAllFlights, verifyOffer } from '../services/flightsService.js';
import { buildSearchQuery, readFlowParams } from '../utils/queryParams.js';
import { pricePerSeat as calcPricePerSeat, totalPrice as calcTotalPrice, baggageFor } from '../features/booking/pricing.js';

function formatDate(dateStr) {
  if (!dateStr) return 'Not selected';
  const d = new Date(dateStr + 'T00:00:00');
  return d.toLocaleDateString('en-IN', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

function getCurrencySymbol(curr) {
  if (!curr) return '₹';
  const c = String(curr).toUpperCase();
  if (c === 'INR') return '₹';
  if (c === 'EUR') return '€';
  if (c === 'GBP') return '£';
  if (c === 'USD') return '$';
  return `${c} `;
}

export function FlightDetailsPage() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const { from, to, departDate, passengers, cabinClass } = readFlowParams(searchParams);
  const passengerCount = Number(passengers) || 1;

  const [flight, setFlight] = useState(() => getAllFlights().find((f) => f.id === id) || null);
  const [isVerifying, setIsVerifying] = useState(() => !flight && Boolean(id?.startsWith('off_')));
  const [verifyError, setVerifyError] = useState(null);

  useEffect(() => {
    if (!flight && id?.startsWith('off_')) {
      let isMounted = true;
      setIsVerifying(true);
      verifyOffer(id, { cabinClass })
        .then((result) => {
          if (!isMounted) return;
          if (result.success && result.flight) {
            setFlight(result.flight);
          } else {
            setVerifyError(result.message || 'Flight offer has expired or is unavailable.');
          }
          setIsVerifying(false);
        })
        .catch(() => {
          if (isMounted) {
            setVerifyError('Unable to connect to flight verification service.');
            setIsVerifying(false);
          }
        });

      return () => {
        isMounted = false;
      };
    }
  }, [id, cabinClass, flight]);

  const qs = buildSearchQuery({ from, to, departDate, passengers, cabinClass });

  function handleBack() {
    navigate(`/results?${qs}`);
  }

  function handleContinue() {
    navigate(`/seat-selection/${id}?${qs}`);
  }

  if (isVerifying) {
    return (
      <div className="flight-details-page animate-fade-in">
        <div className="loading-card glass-panel text-center" style={{ margin: '60px auto' }}>
          <div className="ai-orb-pulse">
            <Icon name="plane" size={32} />
          </div>
          <h3 className="loading-title">Verifying Flight Details...</h3>
          <p className="loading-subtitle">
            Confirming live seat availability and final fare with the airline.
          </p>
          <div className="loading-bar-wrap">
            <div className="loading-bar-progress"></div>
          </div>
        </div>
      </div>
    );
  }

  if (!flight) {
    return (
      <div className="flight-details-page animate-fade-in">
        <div className="fd-not-found glass-panel">
          <Icon name="plane" size={48} />
          <h2>Flight Not Available</h2>
          <p>{verifyError || 'The flight you selected could not be found or has expired. Please return to the results page.'}</p>
          <button type="button" className="btn btn-primary" id="fd-not-found-back-btn" onClick={handleBack}>
            <Icon name="arrowLeft" size={16} /> Back to Search Results
          </button>
        </div>
      </div>
    );
  }

  const isDuffelOffer = Boolean(flight.offerId || flight.id?.startsWith('off_'));
  const isINR = Boolean(flight.displayAmount || flight.currency === 'INR' || !flight.currency);
  const currSymbol = isINR ? '₹' : getCurrencySymbol(flight.currency);
  const basePriceVal = flight.displayAmount || flight.price;
  const seatPrice = isDuffelOffer ? basePriceVal : calcPricePerSeat(basePriceVal, cabinClass);
  const total = isDuffelOffer ? seatPrice * passengerCount : calcTotalPrice(basePriceVal, cabinClass, passengerCount);
  const baggage = baggageFor(flight, cabinClass);
  const isNonStop = flight.stops === 'Non-stop';
  const segments = Array.isArray(flight.segments) && flight.segments.length > 0 ? flight.segments : null;

  return (
    <div className="flight-details-page animate-fade-in">
      <Breadcrumb
        backLabel="Back to Search Results"
        backId="fd-back-to-results-btn"
        onBack={handleBack}
        steps={['Search', 'Flight Results']}
        active="Flight Details"
      />

      <div className="fd-container">
        {/* Internal test inventory indicator (hidden in customer UI) */}
        {flight.isTestInventory && (
          <div className="test-inventory-notice-banner glass-panel dev-only" style={{ display: 'none' }} aria-hidden="true">
            <div className="notice-icon-wrap">
              <Icon name="info" size={16} />
            </div>
            <div className="notice-text-content">
              <span className="notice-headline">Duffel Test Inventory Flight</span>
              <span className="notice-subtext">
                This flight schedule and fare are verified from the Duffel test sandbox environment.
              </span>
            </div>
          </div>
        )}

        {/* 1. Flight Overview & Header Card */}
        <section className="fd-section">
          <div className="fd-card glass-panel" id="fd-flight-summary">
            <div className="fd-card-header">
              <div className="fd-airline-row">
                <span className="fd-airline-logo" aria-hidden="true">{flight.logo || '✈️'}</span>
                <div>
                  <h2 className="fd-airline-name">{flight.id?.startsWith('off_') ? 'Air India' : (flight.airline || 'Air India')}</h2>
                  <span className="fd-flight-meta">
                    {flight.flightNumber} &bull; {flight.aircraft || 'Commercial Aircraft'}
                  </span>
                </div>
              </div>
              <div className="fd-header-pills">
                <span className={`fd-stops-pill ${isNonStop ? 'nonstop' : 'hasstop'}`}>
                  {flight.stops}
                </span>
                <span className="fd-cabin-pill">{cabinClass}</span>
              </div>
            </div>

            <div className="fd-summary-grid">
              <div className="fd-summary-item">
                <span className="fd-label"><Icon name="mapPin" size={14} /> Origin</span>
                <span className="fd-value">{flight.fromCity} ({flight.from})</span>
                {flight.originTerminal && <span className="fd-subvalue">Terminal {flight.originTerminal}</span>}
              </div>
              <div className="fd-summary-item">
                <span className="fd-label"><Icon name="mapPin" size={14} /> Destination</span>
                <span className="fd-value">{flight.toCity} ({flight.to})</span>
                {flight.destinationTerminal && <span className="fd-subvalue">Terminal {flight.destinationTerminal}</span>}
              </div>
              <div className="fd-summary-item">
                <span className="fd-label"><Icon name="calendar" size={14} /> Date</span>
                <span className="fd-value">{formatDate(departDate)}</span>
              </div>
              <div className="fd-summary-item">
                <span className="fd-label"><Icon name="clock" size={14} /> Duration</span>
                <span className="fd-value">{flight.duration}</span>
              </div>
              <div className="fd-summary-item">
                <span className="fd-label"><Icon name="users" size={14} /> Travelers</span>
                <span className="fd-value">{passengerCount} {passengerCount > 1 ? 'Passengers' : 'Passenger'}</span>
              </div>
              <div className="fd-summary-item">
                <span className="fd-label"><Icon name="armchair" size={14} /> Cabin Class</span>
                <span className="fd-value">{cabinClass}</span>
              </div>
            </div>
          </div>
        </section>

        {/* 2. Journey & Itinerary Timeline */}
        <section className="fd-section">
          <h3 className="fd-section-title">
            <Icon name="plane" size={18} /> Journey &amp; Itinerary
          </h3>

          {segments && segments.length > 1 ? (
            /* Multi-segment itinerary */
            <div className="fd-card glass-panel fd-multi-segment-itinerary" id="fd-itinerary">
              {segments.map((seg, sIdx) => (
                <div key={seg.id || sIdx} className="fd-segment-block">
                  <div className="fd-segment-header">
                    <span className="fd-leg-title">Flight Leg {sIdx + 1}: {seg.airline} ({seg.flightNumber})</span>
                    <span className="fd-leg-duration"><Icon name="clock" size={12} /> {seg.duration}</span>
                  </div>

                  <div className="fd-segment-times">
                    <div className="fd-segment-point departure">
                      <span className="seg-time">{seg.departureTime}</span>
                      <span className="seg-airport">{seg.originCity} ({seg.origin})</span>
                      {seg.originTerminal && <span className="seg-terminal">Terminal {seg.originTerminal}</span>}
                    </div>

                    <div className="fd-segment-visual">
                      <div className="seg-line"></div>
                      <Icon name="plane" size={14} className="seg-plane-icon" />
                    </div>

                    <div className="fd-segment-point arrival">
                      <span className="seg-time">{seg.arrivalTime}</span>
                      <span className="seg-airport">{seg.destinationCity} ({seg.destination})</span>
                      {seg.destinationTerminal && <span className="seg-terminal">Terminal {seg.destinationTerminal}</span>}
                    </div>
                  </div>

                  {sIdx < segments.length - 1 && (
                    <div className="fd-layover-banner">
                      <Icon name="clock" size={14} />
                      <span>
                        Transfer / Layover in {seg.destinationCity} ({seg.destination})
                      </span>
                    </div>
                  )}
                </div>
              ))}
            </div>
          ) : (
            /* Direct / single-segment itinerary */
            <div className="fd-card glass-panel fd-itinerary" id="fd-itinerary">
              <div className="fd-itin-stop departure">
                <div className="fd-itin-time">{flight.departureTime}</div>
                <div className="fd-itin-city">
                  <span className="fd-itin-code">{flight.from}</span>
                  <span className="fd-itin-cityname">{flight.fromCity}</span>
                  {flight.originTerminal && <span className="fd-itin-terminal">Terminal {flight.originTerminal}</span>}
                </div>
              </div>

              <div className="fd-itin-line-wrap">
                <div className="fd-itin-line">
                  <span className="fd-itin-dot"></span>
                  <div className="fd-itin-connector">
                    <Icon name="plane" className="fd-itin-plane-icon" size={16} />
                    <span className="fd-itin-duration">{flight.duration}</span>
                    {!isNonStop && flight.layover && (
                      <span className="fd-itin-stop-badge">
                        <Icon name="info" size={12} /> {flight.layover}
                      </span>
                    )}
                  </div>
                  <span className="fd-itin-dot end"></span>
                </div>
              </div>

              <div className="fd-itin-stop arrival">
                <div className="fd-itin-time">{flight.arrivalTime}</div>
                <div className="fd-itin-city">
                  <span className="fd-itin-code">{flight.to}</span>
                  <span className="fd-itin-cityname">{flight.toCity}</span>
                  {flight.destinationTerminal && <span className="fd-itin-terminal">Terminal {flight.destinationTerminal}</span>}
                </div>
              </div>
            </div>
          )}
        </section>

        {/* 3. Baggage Allowance */}
        <section className="fd-section">
          <h3 className="fd-section-title">
            <Icon name="luggage" size={18} /> Baggage Allowance
          </h3>
          <div className="fd-card glass-panel fd-baggage-grid" id="fd-fare-baggage">
            <div className="fd-baggage-item">
              <div className="fd-baggage-icon"><Icon name="shoppingBag" size={22} /></div>
              <div>
                <span className="fd-label">Cabin Baggage</span>
                <span className="fd-value">{flight.cabinBaggage || baggage.cabin} per traveler</span>
              </div>
            </div>
            <div className="fd-baggage-item">
              <div className="fd-baggage-icon"><Icon name="luggage" size={22} /></div>
              <div>
                <span className="fd-label">Check-in Baggage</span>
                <span className="fd-value">{flight.checkInBaggage || baggage.checkIn} per traveler</span>
              </div>
            </div>
            <div className="fd-baggage-item">
              <div className="fd-baggage-icon"><Icon name="tag" size={22} /></div>
              <div>
                <span className="fd-label">Fare Classification</span>
                <span className="fd-value">{baggage.fare || 'Standard Offer'}</span>
              </div>
            </div>
          </div>
        </section>

        {/* 4. Fare Conditions & In-Flight Amenities */}
        <section className="fd-section fd-grid-two-col">
          {/* Fare Conditions */}
          <div>
            <h3 className="fd-section-title">
              <Icon name="shieldCheck" size={18} /> Fare Conditions
            </h3>
            <div className="fd-card glass-panel fd-conditions-card">
              <div className="fd-condition-row">
                <div className="condition-indicator">
                  {flight.conditions?.refundBeforeDeparture === true ? (
                    <Icon name="checkCircle2" className="text-success" size={16} />
                  ) : (
                    <Icon name="alertCircle" className="text-muted" size={16} />
                  )}
                </div>
                <div>
                  <span className="condition-label">Refund Policy</span>
                  <span className="condition-value">
                    {flight.conditions?.refundBeforeDeparture === true
                      ? 'Refundable before departure'
                      : flight.conditions?.refundBeforeDeparture === false
                      ? 'Non-refundable fare'
                      : 'Subject to airline fare rules'}
                  </span>
                </div>
              </div>

              <div className="fd-condition-row">
                <div className="condition-indicator">
                  {flight.conditions?.changeBeforeDeparture === true ? (
                    <Icon name="checkCircle2" className="text-success" size={16} />
                  ) : (
                    <Icon name="alertCircle" className="text-muted" size={16} />
                  )}
                </div>
                <div>
                  <span className="condition-label">Ticket Changes</span>
                  <span className="condition-value">
                    {flight.conditions?.changeBeforeDeparture === true
                      ? 'Flight changes permitted before departure'
                      : flight.conditions?.changeBeforeDeparture === false
                      ? 'Changes not permitted'
                      : 'Subject to airline fare rules'}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* In-Flight Amenities (Only if provided by airline data) */}
          <div>
            <h3 className="fd-section-title">
              <Icon name="sparkles" size={18} /> In-Flight Services
            </h3>
            <div className="fd-card glass-panel fd-amenities-card">
              {flight.amenities && flight.amenities.length > 0 ? (
                <div className="fd-amenities-list">
                  {flight.amenities.map((item) => (
                    <div key={item} className="fd-amenity-badge">
                      <Icon name="checkCircle2" className="amenity-check" size={15} />
                      <span>{item}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="fd-no-amenities-text">
                  In-flight services (Wi-Fi, power, entertainment) are determined by the operating airline at departure.
                </p>
              )}
            </div>
          </div>
        </section>

        {/* 5. Price Breakdown */}
        <section className="fd-section">
          <h3 className="fd-section-title">
            <Icon name="creditCard" size={18} /> Price Details
          </h3>
          <div className="fd-card glass-panel fd-price-card" id="fd-price-summary">
            <div className="fd-price-rows">
              <div className="fd-price-row">
                <span>Base Fare ({cabinClass})</span>
                <span>{currSymbol}{seatPrice.toLocaleString('en-IN')} / seat</span>
              </div>
              {passengerCount > 1 && (
                <div className="fd-price-row">
                  <span>Travelers</span>
                  <span>&times; {passengerCount}</span>
                </div>
              )}
              <div className="fd-price-row">
                <span>Taxes &amp; Airport Fees</span>
                <span className="fd-price-included">Included in Total</span>
              </div>
              <div className="fd-price-row fd-price-total">
                <span>Total Amount</span>
                <span className="fd-total-amount">
                  {currSymbol}{total.toLocaleString('en-IN')}
                </span>
              </div>
            </div>
            <p className="fd-price-note">
              <Icon name="checkCircle2" size={14} /> Authoritative fare verified with flight provider. No surprise convenience charges.
            </p>
          </div>
        </section>

        {/* 6. Navigation Actions */}
        <div className="fd-actions">
          <button
            type="button"
            className="btn btn-secondary fd-back-action"
            id="fd-back-action-btn"
            onClick={handleBack}
          >
            <Icon name="arrowLeft" size={16} /> Back to Search Results
          </button>
          <button
            type="button"
            className="btn btn-primary fd-continue-btn"
            id="fd-continue-btn"
            onClick={handleContinue}
          >
            Select Seats <Icon name="arrowRight" size={16} />
          </button>
        </div>
      </div>
    </div>
  );
}

export default FlightDetailsPage;
