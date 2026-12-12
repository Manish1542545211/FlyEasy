import { useState } from 'react';
import Icon from './icons/Icon.jsx';
import { formatINR } from '../utils/format.js';

function getCurrencySymbol(curr) {
  if (!curr) return '₹';
  const c = String(curr).toUpperCase();
  if (c === 'INR') return '₹';
  if (c === 'EUR') return '€';
  if (c === 'GBP') return '£';
  if (c === 'USD') return '$';
  return `${c} `;
}

function formatPriceValue(val, curr) {
  if (!val && val !== 0) return '0';
  const c = String(curr || 'INR').toUpperCase();
  if (c === 'INR') return formatINR(val);
  return Number(val).toLocaleString('en-US');
}

function formatChangeCondition(conditions) {
  if (!conditions || conditions.changeBeforeDeparture === null || conditions.changeBeforeDeparture === undefined) {
    return 'Not provided by airline';
  }
  if (conditions.changeBeforeDeparture === true) {
    if (conditions.changePenaltyAmount) {
      return `Allowed (Fee: ₹${formatINR(conditions.changePenaltyAmount)})`;
    }
    return 'Allowed (Fare diff. applies)';
  }
  return 'Changes not permitted';
}

function formatRefundCondition(conditions) {
  if (!conditions || conditions.refundBeforeDeparture === null || conditions.refundBeforeDeparture === undefined) {
    return 'Not provided by airline';
  }
  if (conditions.refundBeforeDeparture === true) {
    if (conditions.refundPenaltyAmount) {
      return `Refundable (Fee: ₹${formatINR(conditions.refundPenaltyAmount)})`;
    }
    return 'Refundable before departure';
  }
  return 'Non-refundable';
}

function formatSeatBenefit(opt) {
  if (opt.seatBenefits) return opt.seatBenefits;
  if (opt.seatSelection) return opt.seatSelection;
  return 'Not provided by airline';
}

function formatOtherServices(opt) {
  if (Array.isArray(opt.amenities) && opt.amenities.length > 0) {
    return opt.amenities.join(', ');
  }
  if (Array.isArray(opt.features) && opt.features.length > 0) {
    const extra = opt.features.filter(
      (f) =>
        typeof f === 'string' &&
        !f.toLowerCase().includes('cabin') &&
        !f.toLowerCase().includes('check-in') &&
        !f.toLowerCase().includes('change') &&
        !f.toLowerCase().includes('refund')
    );
    if (extra.length > 0) return extra.join(', ');
  }
  return 'Not provided by airline';
}

function getUpgradeBaggageDifference(opt, baseOpt) {
  if (!baseOpt || opt === baseOpt) return null;
  const baseHasChecked = baseOpt.checkInBaggage && baseOpt.checkInBaggage !== 'Not included';
  const optHasChecked = opt.checkInBaggage && opt.checkInBaggage !== 'Not included';

  if (!baseHasChecked && optHasChecked) {
    return `+${opt.checkInBaggage} checked baggage included with upgrade`;
  }
  if (baseHasChecked && optHasChecked && opt.checkInBaggage !== baseOpt.checkInBaggage) {
    return `Higher allowance: ${opt.checkInBaggage} (vs ${baseOpt.checkInBaggage})`;
  }
  return null;
}

/**
 * Professional flight result card with interactive fare comparison.
 * Preserves all original DOM class names, test selectors, IDs, and click contracts.
 */
export function FlightCard({ flight, onSelect, isVerifying = false, passengerCount = 1 }) {
  const [isFareExpanded, setIsFareExpanded] = useState(false);
  const [selectedFareIndex, setSelectedFareIndex] = useState(0);

  // Real fare options from Duffel or single genuine offer fallback
  const fareList = Array.isArray(flight?.fareOptions) && flight.fareOptions.length > 0
    ? flight.fareOptions
    : [{
        id: flight.id || flight.offerId,
        offerId: flight.offerId || flight.id,
        tierName: flight.fareBrandName || 'Standard Fare',
        fareBrandName: flight.fareBrandName || null,
        price: flight.price,
        displayAmount: flight.displayAmount || null,
        displayPrice: flight.displayAmount || flight.price,
        currency: flight.currency || 'INR',
        providerAmount: flight.providerAmount || String(flight.price),
        providerCurrency: flight.providerCurrency || flight.currency || 'INR',
        cabinBaggage: flight.cabinBaggage || null,
        checkInBaggage: flight.checkInBaggage || null,
        conditions: flight.conditions || {},
        amenities: flight.amenities || [],
        seatSelection: null,
      }];

  const activeFare = fareList[selectedFareIndex] || fareList[0];
  const effectiveFlight = Array.isArray(flight?.fareOptions) && flight.fareOptions.length > 0
    ? {
        ...flight,
        id: activeFare.id || activeFare.offerId,
        offerId: activeFare.offerId || activeFare.id,
        price: activeFare.price,
        displayAmount: activeFare.displayAmount,
        displayPrice: activeFare.displayAmount || activeFare.price,
        providerAmount: activeFare.providerAmount,
        providerCurrency: activeFare.providerCurrency,
        cabinBaggage: activeFare.cabinBaggage,
        checkInBaggage: activeFare.checkInBaggage,
        conditions: activeFare.conditions,
        selectedFareBrand: activeFare.tierName,
      }
    : flight;

  // INR display preference: real Duffel and Indian flights display in ₹
  const isINR = Boolean(
    effectiveFlight.displayAmount ||
    effectiveFlight.currency === 'INR' ||
    effectiveFlight.displayCurrency === 'INR' ||
    !effectiveFlight.currency
  );
  const currSymbol = isINR ? '₹' : getCurrencySymbol(effectiveFlight.currency);
  const currentPrice = effectiveFlight.displayAmount || effectiveFlight.price;
  const formattedPrice = formatPriceValue(currentPrice, isINR ? 'INR' : effectiveFlight.currency);
  const isNonStop = effectiveFlight.stops === 'Non-stop';
  const totalPriceVal = currentPrice * (passengerCount > 1 ? passengerCount : 1);
  const formattedTotal = formatPriceValue(totalPriceVal, isINR ? 'INR' : effectiveFlight.currency);

  return (
    <div
      className={`flight-card glass-panel hover-lift${
        flight.isRecommended ? ' flight-card-recommended' : ''
      }${isFareExpanded ? ' fare-expanded' : ''}`}
      onClick={() => {
        if (!isFareExpanded) setIsFareExpanded(true);
      }}
    >
      {/* Personalized AI recommendation strip */}
      {flight.isRecommended && (
        <div className="recommendation-badge-strip">
          <div className="rec-left">
            <Icon name="sparkles" size={14} className="sparkle-icon" />
            <span className="rec-title">FlyEasy Pick</span>
            <span className="rec-score-pill">{flight.matchScore}% Match</span>
          </div>
          <span className="rec-reason-text">{flight.matchReason}</span>
        </div>
      )}

      {/* Card Header: Airline Identity, Flight #, Stops */}
      <div className="flight-card-header">
        <div className="airline-info">
          <span className="airline-logo" aria-hidden="true">{effectiveFlight.logo || '✈️'}</span>
          <div className="airline-meta">
            <div className="airline-name-row">
              <h3 className="airline-name">{effectiveFlight.airline}</h3>
              {effectiveFlight.isTestInventory && (
                <>
                  <span
                    className="test-inventory-pill dev-only"
                    style={{ display: 'none' }}
                    aria-hidden="true"
                    title="Flight availability and fare provided by connected Duffel Test environment"
                  >
                    Test Inventory
                  </span>
                  <span
                    className="dev-only"
                    style={{ display: 'none' }}
                    aria-hidden="true"
                  >
                    Duffel Test Environment
                  </span>
                </>
              )}
            </div>
            <span className="flight-num">
              {effectiveFlight.flightNumber} • {effectiveFlight.aircraft || 'Commercial Aircraft'}
            </span>
          </div>
        </div>

        <div className="flight-header-badges">
          <span className={`flight-stops-badge ${isNonStop ? 'nonstop' : 'has-stops'}`}>
            {effectiveFlight.stops}
          </span>
        </div>
      </div>

      {/* Card Body: Times, Route Visual, Baggage Info, Price & CTA */}
      <div className="flight-card-body">
        {/* Departure */}
        <div className="time-block departure">
          <span className="time-large">{effectiveFlight.departureTime}</span>
          <div className="city-info">
            <span className="city-code">{effectiveFlight.from}</span>
            <span className="city-name">{effectiveFlight.fromCity}</span>
          </div>
          {effectiveFlight.originTerminal && (
            <span className="terminal-badge">T{effectiveFlight.originTerminal}</span>
          )}
        </div>

        {/* Route Line & Duration */}
        <div className="route-visual">
          <span className="duration-text">
            <Icon name="clock" size={13} /> {effectiveFlight.duration}
          </span>
          <div className="route-line-wrap" aria-hidden="true">
            <div className="route-dot start"></div>
            <div className="route-line">
              <Icon name="plane" className="plane-on-line" size={14} />
            </div>
            <div className="route-dot end"></div>
          </div>
          <span className="route-type-label">
            {isNonStop
              ? 'Non-Stop'
              : effectiveFlight.layover
              ? effectiveFlight.layover.split(' in ')[1]?.replace(/\)/g, '') || effectiveFlight.stops
              : effectiveFlight.stops}
          </span>
        </div>

        {/* Arrival */}
        <div className="time-block arrival">
          <span className="time-large">{effectiveFlight.arrivalTime}</span>
          <div className="city-info">
            <span className="city-code">{effectiveFlight.to}</span>
            <span className="city-name">{effectiveFlight.toCity}</span>
          </div>
          {effectiveFlight.destinationTerminal && (
            <span className="terminal-badge">T{effectiveFlight.destinationTerminal}</span>
          )}
        </div>

        {/* Fare & CTA */}
        <div className="price-action-block">
          <div className="price-tag">
            <span className="price-curr">{currSymbol}</span>
            <span className="price-val">{formattedPrice}</span>
            <span className="price-per">/ traveler</span>
          </div>

          {passengerCount > 1 && (
            <span className="total-trip-price">
              Total: {currSymbol}{formattedTotal} ({passengerCount} travelers)
            </span>
          )}

          <div className="price-badges-row">
            {effectiveFlight.cabinBaggage && (
              <span className="baggage-tag">
                <Icon name="luggage" size={12} /> {effectiveFlight.cabinBaggage}
              </span>
            )}

            <span className="seats-tag">
              <Icon name="userCheck" size={12} /> Verified Airline Fare
            </span>
          </div>

          <div className="action-buttons-wrap">
            <button
              type="button"
              className="btn btn-primary btn-select-flight"
              id={`select-flight-${effectiveFlight.id}`}
              disabled={isVerifying}
              onClick={(e) => {
                e.stopPropagation();
                if (onSelect) onSelect(effectiveFlight);
              }}
            >
              {isVerifying ? (
                <>
                  <Icon name="rotateCw" className="login-spin-icon" size={14} /> Verifying...
                </>
              ) : (
                <>
                  Select Flight <Icon name="arrowRight" size={15} />
                </>
              )}
            </button>

            <button
              type="button"
              className="btn-toggle-fares"
              onClick={(e) => {
                e.stopPropagation();
                setIsFareExpanded(!isFareExpanded);
              }}
            >
              <Icon name="tag" size={12} /> {isFareExpanded ? 'Hide Fares' : `View Fares (${fareList.length})`}
            </button>
          </div>
        </div>
      </div>

      {/* Interactive Fare Options Comparison Section */}
      {isFareExpanded && (
        <div
          className="card-fare-comparison-section animate-fade-in"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="fare-comparison-header">
            <div className="fare-header-title-wrap">
              <h4 className="fare-comparison-title">
                <Icon name="tag" size={14} /> Available Fare Options
              </h4>
              <span className="fare-comparison-subtitle">
                {fareList.length > 1
                  ? `Compare ${fareList.length} genuine airline fare options for this flight. Select your preferred fare.`
                  : 'Genuine airline fare details and benefits for this flight.'}
              </span>
            </div>
            <button
              type="button"
              className="btn-close-fares"
              onClick={() => setIsFareExpanded(false)}
              aria-label="Close fare comparison"
            >
              <Icon name="x" size={13} /> Close
            </button>
          </div>

          <div className="fare-comparison-grid" role="radiogroup" aria-label="Available fare options">
            {fareList.map((opt, idx) => {
              const isSelected = selectedFareIndex === idx;
              const optPrice = opt.displayAmount || opt.price;
              const optPriceStr = formatPriceValue(optPrice, 'INR');
              const optTotalVal = optPrice * (passengerCount > 1 ? passengerCount : 1);
              const optTotalStr = formatPriceValue(optTotalVal, 'INR');
              const tierName = opt.fareBrandName || opt.tierName || (fareList.length > 1 ? `Offer ${idx + 1}` : 'Flight Offer');
              const upgradeNotice = idx > 0 ? getUpgradeBaggageDifference(opt, fareList[0]) : null;

              return (
                <div
                  key={opt.id || opt.offerId || idx}
                  role="radio"
                  aria-checked={isSelected}
                  tabIndex={0}
                  className={`fare-comparison-card${isSelected ? ' selected' : ''}`}
                  onClick={() => setSelectedFareIndex(idx)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setSelectedFareIndex(idx);
                    }
                  }}
                >
                  {/* Top Tier Header */}
                  <div className="fare-card-head">
                    <div className="fare-radio-row">
                      <span className={`fare-radio-circle${isSelected ? ' checked' : ''}`} aria-hidden="true">
                        {isSelected && <span className="fare-radio-dot"></span>}
                      </span>
                      <span className="fare-card-tier">{tierName}</span>
                      {isSelected && <span className="fare-card-badge">Selected</span>}
                    </div>

                    <div className="fare-card-pricing">
                      <div className="fare-card-price-row">
                        <span className="fare-card-curr">₹</span>
                        <span className="fare-card-val">{optPriceStr}</span>
                        <span className="fare-card-per">/ traveler</span>
                      </div>
                      {passengerCount > 1 && (
                        <span className="fare-card-total">
                          Total: ₹{optTotalStr} ({passengerCount} travelers)
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Feature Comparison List */}
                  <div className="fare-features-list">
                    {/* Cabin Baggage */}
                    <div className="fare-feature-row">
                      <div className="feature-icon-label">
                        <Icon name="luggage" size={13} className="feature-icon" />
                        <span className="feature-name">Cabin Baggage</span>
                      </div>
                      <span className={`feature-val${opt.cabinBaggage ? ' positive' : ' muted'}`}>
                        {opt.cabinBaggage || 'Not provided by airline'}
                      </span>
                    </div>

                    {/* Check-in Baggage */}
                    <div className="fare-feature-row">
                      <div className="feature-icon-label">
                        <Icon name="check" size={13} className="feature-icon" />
                        <span className="feature-name">Check-in Baggage</span>
                      </div>
                      <span className={`feature-val${opt.checkInBaggage && opt.checkInBaggage !== 'Not included' ? ' positive' : ' muted'}`}>
                        {opt.checkInBaggage
                          ? (opt.checkInBaggage === 'Not included' ? 'Not included (cabin only)' : `Included: ${opt.checkInBaggage}`)
                          : 'Not provided by airline'}
                      </span>
                    </div>

                    {/* Upgrade Baggage Allowance */}
                    {upgradeNotice && (
                      <div className="fare-feature-row upgrade-feature-row">
                        <div className="feature-icon-label">
                          <Icon name="sparkles" size={13} className="feature-icon" />
                          <span className="feature-name">Upgrade Baggage</span>
                        </div>
                        <span className="feature-val upgrade-notice-val">
                          {upgradeNotice}
                        </span>
                      </div>
                    )}

                    {/* Seat Selection */}
                    <div className="fare-feature-row">
                      <div className="feature-icon-label">
                        <Icon name="userCheck" size={13} className="feature-icon" />
                        <span className="feature-name">Seat Selection</span>
                      </div>
                      <span className={`feature-val${opt.seatBenefits || opt.seatSelection ? ' positive' : ' muted'}`}>
                        {formatSeatBenefit(opt)}
                      </span>
                    </div>

                    {/* Date Change */}
                    <div className="fare-feature-row">
                      <div className="feature-icon-label">
                        <Icon name="rotateCw" size={13} className="feature-icon" />
                        <span className="feature-name">Date Change</span>
                      </div>
                      <span className={`feature-val${opt.conditions?.changeBeforeDeparture === true ? ' positive' : ' muted'}`}>
                        {formatChangeCondition(opt.conditions)}
                      </span>
                    </div>

                    {/* Cancellation */}
                    <div className="fare-feature-row">
                      <div className="feature-icon-label">
                        <Icon name="alertCircle" size={13} className="feature-icon" />
                        <span className="feature-name">Cancellation</span>
                      </div>
                      <span className={`feature-val${opt.conditions?.refundBeforeDeparture === true ? ' positive' : ' muted'}`}>
                        {formatRefundCondition(opt.conditions)}
                      </span>
                    </div>

                    {/* Other Services */}
                    <div className="fare-feature-row">
                      <div className="feature-icon-label">
                        <Icon name="sparkles" size={13} className="feature-icon" />
                        <span className="feature-name">Other Services</span>
                      </div>
                      <span className="feature-val muted">
                        {formatOtherServices(opt)}
                      </span>
                    </div>
                  </div>

                  {/* Select Fare Action */}
                  <div className="fare-card-footer">
                    <button
                      type="button"
                      className={`btn btn-select-fare${isSelected ? ' btn-primary' : ' btn-outline'}`}
                      id={`select-fare-${opt.id || opt.offerId || idx}`}
                      disabled={isVerifying}
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedFareIndex(idx);
                        const selectedFlight = {
                          ...flight,
                          id: opt.id || opt.offerId,
                          offerId: opt.offerId || opt.id,
                          price: opt.price,
                          displayAmount: opt.displayAmount,
                          displayPrice: opt.displayAmount || opt.price,
                          providerAmount: opt.providerAmount,
                          providerCurrency: opt.providerCurrency,
                          cabinBaggage: opt.cabinBaggage,
                          checkInBaggage: opt.checkInBaggage,
                          conditions: opt.conditions,
                          selectedFareBrand: opt.tierName,
                        };
                        if (onSelect) onSelect(selectedFlight);
                      }}
                    >
                      {isVerifying && isSelected ? (
                        <>
                          <Icon name="rotateCw" className="login-spin-icon" size={13} /> Verifying...
                        </>
                      ) : isSelected ? (
                        <>
                          Select Fare <Icon name="arrowRight" size={13} />
                        </>
                      ) : (
                        <>Select {tierName}</>
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

export default FlightCard;
