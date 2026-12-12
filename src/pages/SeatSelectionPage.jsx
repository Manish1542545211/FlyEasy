import { useState, useEffect, useMemo } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router';
import Icon from '../components/icons/Icon.jsx';
import Breadcrumb from '../components/Breadcrumb.jsx';
import { getAllFlights, verifyOffer, getSeatMaps } from '../services/flightsService.js';
import { readFlowParams } from '../utils/queryParams.js';
import { UNAVAILABLE_SEATS, SEAT_COLUMNS, TOTAL_ROWS } from '../features/booking/seatMap.js';
import { formatINR, convertToINR } from '../utils/format.js';

export function SeatSelectionPage() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const { from, to, departDate, passengers, cabinClass } = readFlowParams(searchParams);
  const passengerCount = Number(passengers) || 1;

  const [flight, setFlight] = useState(() => getAllFlights().find((f) => f.id === id) || null);
  const [selectedSeats, setSelectedSeats] = useState([]);
  const [selectedSeatObjects, setSelectedSeatObjects] = useState([]);
  const [errorMsg, setErrorMsg] = useState('');

  // Duffel seat map state
  const isDuffelFlight = Boolean(id && String(id).startsWith('off_'));
  const [seatMaps, setSeatMaps] = useState([]);
  const [hasSeatMaps, setHasSeatMaps] = useState(isDuffelFlight ? null : true);
  const [apiError, setApiError] = useState(null);
  const [isLoadingSeatMaps, setIsLoadingSeatMaps] = useState(isDuffelFlight);
  const [selectedSegmentIndex, setSelectedSegmentIndex] = useState(0);
  const [selectedCabinIndex, setSelectedCabinIndex] = useState(0);
  const [seatMapOfferId, setSeatMapOfferId] = useState(null);

  const [isLoadingFlight, setIsLoadingFlight] = useState(!flight && isDuffelFlight);

  // Restore flight data if page was directly loaded/refreshed
  useEffect(() => {
    if (!flight && isDuffelFlight) {
      setIsLoadingFlight(true);
      verifyOffer(id, { cabinClass })
        .then((result) => {
          if (result.success && result.flight) {
            setFlight(result.flight);
          }
        })
        .catch(() => {})
        .finally(() => {
          setIsLoadingFlight(false);
        });
    }
  }, [id, isDuffelFlight, cabinClass, flight]);

  // Fetch real Duffel seat map
  const fetchSeatMaps = () => {
    if (!isDuffelFlight) {
      setIsLoadingSeatMaps(false);
      setHasSeatMaps(true);
      return;
    }

    setIsLoadingSeatMaps(true);
    setApiError(null);

    getSeatMaps(id)
      .then((result) => {
        if (result.success) {
          setHasSeatMaps(result.hasSeatMaps);
          setSeatMaps(result.seatMaps || []);
          if (result.seatMapOfferId) {
            setSeatMapOfferId(result.seatMapOfferId);
          }
          setApiError(null);
          setErrorMsg('');
        } else {
          setHasSeatMaps(null);
          setSeatMaps([]);
          setApiError({
            error: result.error || 'SEAT_MAP_ERROR',
            message: result.message || 'Unable to retrieve seat map from airline.',
          });
          setErrorMsg('');
        }
        setIsLoadingSeatMaps(false);
      })
      .catch((err) => {
        setHasSeatMaps(null);
        setSeatMaps([]);
        setApiError({
          error: 'NETWORK_ERROR',
          message: err?.message || 'Failed to retrieve seat map due to a network connection error.',
        });
        setIsLoadingSeatMaps(false);
      });
  };

  useEffect(() => {
    fetchSeatMaps();
  }, [id, isDuffelFlight]);

  function handleBack() {
    const qs = new URLSearchParams({ from, to, departDate, passengers, cabinClass }).toString();
    navigate(`/flights/${id}?${qs}`);
  }

  function handleContinue() {
    if (hasSeatMaps) {
      if (isDuffelFlight) {
        const segmentId = activeSeatMap?.segmentId || activeSeatMap?.id || 'seg_0';
        const legSeats = selectedSeatObjects.filter((s) => s.segmentId === segmentId);

        if (legSeats.length > 0 && legSeats.length !== passengerCount) {
          setErrorMsg(`Please select exactly ${passengerCount} seat${passengerCount > 1 ? 's' : ''} for each traveler.`);
          return;
        }
      } else {
        if (selectedSeats.length > 0 && selectedSeats.length !== passengerCount) {
          setErrorMsg(`Please select exactly ${passengerCount} seat${passengerCount > 1 ? 's' : ''} for each traveler.`);
          return;
        }
      }
    }

    const selectedServiceIds = selectedSeatObjects.map((s) => s.serviceId).filter(Boolean);
    const targetFlightId = (selectedServiceIds.length > 0 && seatMapOfferId) ? seatMapOfferId : id;
    const qs = new URLSearchParams({
      flightId: targetFlightId,
      seats: selectedSeats.length > 0 ? selectedSeats.join(',') : 'Unassigned',
      ...(selectedServiceIds.length > 0 ? { seatServiceIds: selectedServiceIds.join(',') } : {}),
      from,
      to,
      departDate,
      passengers,
      cabinClass,
    }).toString();

    navigate(`/passenger-details?${qs}`);
  }

  function handleContinueNoSeats() {
    const qs = new URLSearchParams({
      flightId: id,
      seats: 'Unassigned',
      from,
      to,
      departDate,
      passengers,
      cabinClass,
    }).toString();

    navigate(`/passenger-details?${qs}`);
  }

  // Active seat map and matching cabin
  const activeSeatMap = isDuffelFlight && seatMaps.length > 0 ? seatMaps[selectedSegmentIndex] || seatMaps[0] : null;

  useEffect(() => {
    if (!activeSeatMap?.cabins?.length) return;
    const reqCabin = String(cabinClass || 'economy').toLowerCase();
    const matchedIdx = activeSeatMap.cabins.findIndex((c) => {
      const cName = String(c.cabinClass || '').toLowerCase();
      return cName === reqCabin || cName.includes(reqCabin) || reqCabin.includes(cName);
    });
    setSelectedCabinIndex(matchedIdx >= 0 ? matchedIdx : 0);
  }, [activeSeatMap, cabinClass]);

  const activeCabin = activeSeatMap?.cabins?.[selectedCabinIndex] || activeSeatMap?.cabins?.[0] || null;

  // Click handler for real Duffel seat elements
  function handleDuffelSeatClick(seatEl, segmentId) {
    if (!seatEl.available) return;

    const label = seatEl.designator;
    const isAlreadySelected = selectedSeatObjects.some(
      (s) => s.designator === label && s.segmentId === segmentId
    );

    if (isAlreadySelected) {
      const updated = selectedSeatObjects.filter(
        (s) => !(s.designator === label && s.segmentId === segmentId)
      );
      setSelectedSeatObjects(updated);
      setSelectedSeats(updated.map((s) => s.designator));
      setErrorMsg('');
      return;
    }

    const currentLegSeats = selectedSeatObjects.filter((s) => s.segmentId === segmentId);
    if (currentLegSeats.length >= passengerCount) {
      setErrorMsg(
        `You can only select ${passengerCount} seat${passengerCount > 1 ? 's' : ''} for this leg.`
      );
      return;
    }

    const seatFeeINR = seatEl.displayPrice ?? (seatEl.currency === 'INR' ? seatEl.price : convertToINR(seatEl.price, seatEl.currency));

    const updated = [
      ...selectedSeatObjects,
      {
        designator: label,
        serviceId: seatEl.serviceId,
        price: seatFeeINR,
        rawPrice: seatEl.price,
        currency: 'INR',
        providerCurrency: seatEl.providerCurrency || seatEl.currency,
        passengerId: seatEl.passengerId,
        segmentId,
      },
    ];
    setSelectedSeatObjects(updated);
    setSelectedSeats(updated.map((s) => s.designator));
    setErrorMsg('');
  }

  // Click handler for mock seats (offline fallback)
  function handleMockSeatClick(seatLabel) {
    if (UNAVAILABLE_SEATS.includes(seatLabel)) return;

    if (selectedSeats.includes(seatLabel)) {
      setSelectedSeats((prev) => prev.filter((s) => s !== seatLabel));
      setErrorMsg('');
      return;
    }

    if (selectedSeats.length >= passengerCount) {
      setErrorMsg(`You can only select ${passengerCount} seat${passengerCount > 1 ? 's' : ''}.`);
      return;
    }

    setSelectedSeats((prev) => [...prev, seatLabel]);
    setErrorMsg('');
  }

  if (isLoadingSeatMaps || isLoadingFlight) {
    return (
      <div className="seat-selection-page animate-fade-in">
        <Breadcrumb
          backLabel="Back to Flight Details"
          backId="ss-breadcrumb-back-btn"
          onBack={handleBack}
          steps={['Search', 'Results', 'Details']}
          active="Seat Selection"
        />
        <div className="ss-container">
          <div className="loading-card glass-panel text-center" style={{ margin: '60px auto' }}>
            <div className="ai-orb-pulse">
              <Icon name="armchair" size={32} />
            </div>
            <h3 className="loading-title">Loading Aircraft Seat Map...</h3>
            <p className="loading-subtitle">
              Retrieving live cabin structure and seat availability from the airline.
            </p>
            <div className="loading-bar-wrap">
              <div className="loading-bar-progress"></div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!flight) {
    return (
      <div className="seat-selection-page animate-fade-in">
        <div className="fd-not-found glass-panel">
          <Icon name="plane" size={48} />
          <h2>Flight Not Found</h2>
          <p>The selected flight could not be found. Please go back and try again.</p>
          <button
            type="button"
            className="btn btn-primary"
            id="ss-not-found-back-btn"
            onClick={() => navigate('/book')}
          >
            <Icon name="arrowLeft" size={16} /> Back to Search
          </button>
        </div>
      </div>
    );
  }

  // Calculate totals strictly in INR
  const flightPriceINR = flight.displayAmount || (flight.currency === 'INR' ? flight.price : convertToINR(flight.price, flight.currency));
  const baseFlightTotal = flightPriceINR * passengerCount;
  const totalSeatFee = selectedSeatObjects.reduce((sum, s) => sum + (s.price || 0), 0);
  const grandTotal = baseFlightTotal + totalSeatFee;

  return (
    <div className="seat-selection-page animate-fade-in">
      <Breadcrumb
        backLabel="Back to Flight Details"
        backId="ss-breadcrumb-back-btn"
        onBack={handleBack}
        steps={['Search', 'Results', 'Details']}
        active="Seat Selection"
      />

      <div className="ss-container">
        {/* Page Title & Instructions */}
        <div className="ss-page-header">
          <h1 className="ss-page-title">
            Select Your Seat{passengerCount > 1 ? 's' : ''}
          </h1>
          <p className="ss-page-subtitle">
            {hasSeatMaps ? (
              <>
                Choose your preferred seats on the aircraft. Please select{' '}
                <strong>{passengerCount} seat{passengerCount > 1 ? 's' : ''}</strong> for {passengerCount} traveler{passengerCount > 1 ? 's' : ''}.
              </>
            ) : (
              'Review airline seat assignment policy for this flight.'
            )}
          </p>
        </div>

        {/* Flight Summary Strip */}
        <div className="ss-flight-summary glass-panel">
          <div className="ss-summary-left">
            <span className="ss-airline-logo" aria-hidden="true">{flight.logo || '✈️'}</span>
            <div>
              <strong className="ss-airline-name">{flight.id?.startsWith('off_') ? 'Air India' : (flight.airline || 'Air India')}</strong>
              <span className="ss-flight-num">{flight.flightNumber} • {flight.aircraft || 'Commercial Aircraft'}</span>
            </div>
          </div>
          <div className="ss-summary-right">
            <span className="ss-route">
              <Icon name="mapPin" size={14} />
              {flight.fromCity} ({flight.from})
              <span className="ss-route-arrow">→</span>
              {flight.toCity} ({flight.to})
            </span>
            <span className="ss-time">
              <Icon name="clock" size={13} /> {flight.departureTime} — {flight.arrivalTime}
            </span>
          </div>
        </div>

        {/* Multi-segment selector if offer contains multiple legs */}
        {isDuffelFlight && seatMaps.length > 1 && (
          <div className="ss-segment-tabs glass-panel">
            <span className="ss-segment-tabs-label">
              <Icon name="plane" size={14} /> Flight Segment:
            </span>
            <div className="ss-leg-buttons">
              {seatMaps.map((sm, idx) => (
                <button
                  key={sm.segmentId || idx}
                  type="button"
                  className={`tab-btn${selectedSegmentIndex === idx ? ' active' : ''}`}
                  onClick={() => setSelectedSegmentIndex(idx)}
                >
                  Leg {idx + 1}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* CASE 3: API Error / Service failure (Auth, Rate Limit, Network, Expired) */}
        {isDuffelFlight && apiError ? (
          <div className="no-seats-card glass-panel animate-fade-in" style={{ margin: '30px auto', maxWidth: '640px' }} role="alert">
            <div className="no-seats-icon-circle" style={{ background: '#fef2f2', color: '#dc2626' }}>
              <Icon name="alertCircle" size={40} />
            </div>
            <h3>Seat Map Service Temporarily Unavailable</h3>
            <p className="no-seats-description">
              {apiError.message || 'We encountered an issue communicating with the airline seat service.'}
            </p>
            <div style={{ display: 'flex', gap: '12px', justifyContent: 'center', marginTop: '24px', flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn btn-primary btn-lg"
                id="ss-continue-error-btn"
                onClick={handleContinueNoSeats}
              >
                Continue without Selecting Seats <Icon name="arrowRight" size={16} />
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-lg"
                id="ss-retry-btn"
                onClick={fetchSeatMaps}
              >
                Retry
              </button>
            </div>
          </div>
        ) : isDuffelFlight && hasSeatMaps === false ? (
          /* CASE 1: Airline advance seat map genuinely not offered (422) */
          <div className="no-seats-card glass-panel animate-fade-in" style={{ margin: '30px auto', maxWidth: '640px' }}>
            <div className="no-seats-icon-circle">
              <Icon name="armchair" size={40} />
            </div>
            <h3>Seat Selection Isn't Available for This Flight</h3>
            <p className="no-seats-description">
              Seat selection isn't available for this flight through the current provider.
            </p>

            <button
              type="button"
              className="btn btn-primary btn-lg"
              id="ss-continue-no-seats-btn"
              onClick={handleContinueNoSeats}
            >
              Continue to Passenger Details <Icon name="arrowRight" size={16} />
            </button>
          </div>
        ) : (
          /* CASE 2: Seat Map available */
          <>
            {/* Multi-cabin selector if aircraft has multiple cabin classes */}
            {isDuffelFlight && activeSeatMap?.cabins?.length > 1 && (
              <div className="ss-segment-tabs glass-panel" style={{ marginBottom: '16px' }}>
                <span className="ss-segment-tabs-label">
                  <Icon name="armchair" size={14} /> Cabin Class:
                </span>
                <div className="ss-leg-buttons">
                  {activeSeatMap.cabins.map((cab, idx) => (
                    <button
                      key={cab.cabinClass || idx}
                      type="button"
                      className={`tab-btn${selectedCabinIndex === idx ? ' active' : ''}`}
                      onClick={() => setSelectedCabinIndex(idx)}
                    >
                      {cab.cabinClass ? cab.cabinClass.toUpperCase() : `Cabin ${idx + 1}`}
                    </button>
                  ))}
                </div>
              </div>
            )}
            {/* Seat Legend */}
            <div className="ss-legend glass-panel">
              <div className="ss-legend-item">
                <span className="ss-legend-box available"></span>
                <span>Available</span>
              </div>
              <div className="ss-legend-item">
                <span className="ss-legend-box selected"></span>
                <span>Selected</span>
              </div>
              <div className="ss-legend-item">
                <span className="ss-legend-box booked"></span>
                <span>Unavailable / Occupied</span>
              </div>
              <div className="ss-legend-item">
                <span className="ss-legend-box paid-seat"></span>
                <span>Paid / Extra Seat</span>
              </div>
            </div>

            {/* Aircraft Fuselage Layout */}
            <div className="ss-airplane-fuselage glass-panel">
              {/* Cockpit Cone */}
              <div className="ss-cockpit-nose">
                <div className="cockpit-windows">
                  <span className="window-pane"></span>
                  <span className="window-pane"></span>
                  <span className="window-pane"></span>
                </div>
                <span className="cockpit-label">
                  Front of Aircraft {activeCabin?.cabinClass ? `• ${activeCabin.cabinClass.toUpperCase()}` : ''}
                </span>
              </div>

              {/* REAL DUFFEL SEAT MAP RENDERING */}
              {isDuffelFlight && activeCabin?.rows ? (
                <div className="ss-rows duffel-cabin-rows">
                  {activeCabin.rows.map((row, rIdx) => (
                    <div key={row.rowNumber || rIdx} className="ss-row-flex">
                      <span className="ss-row-num">
                        {String(row.rowNumber).padStart(2, '0')}
                      </span>
                      {row.sections?.map((section, sIdx) => (
                        <div key={sIdx} className="ss-section">
                          {sIdx > 0 && <span className="ss-aisle-gap" aria-hidden="true">AISLE</span>}
                          {section.map((el, elIdx) => {
                            if (el.type !== 'seat' || !el.designator) {
                              return (
                                <span
                                  key={el.id || `empty-${elIdx}`}
                                  className="ss-seat-empty"
                                ></span>
                              );
                            }

                            const currentSegmentId = activeSeatMap?.segmentId || activeSeatMap?.id || 'seg_0';
                            const isSelected = selectedSeatObjects.some(
                              (s) => s.designator === el.designator && s.segmentId === currentSegmentId
                            );
                            const isAvailable = el.available;
                            const isPaid = el.price > 0 || (el.displayPrice && el.displayPrice > 0);

                            let seatClass = 'ss-seat available';
                            if (!isAvailable) seatClass = 'ss-seat booked';
                            else if (isSelected) seatClass = 'ss-seat selected';
                            else if (isPaid) seatClass = 'ss-seat available paid-seat';

                            const colLetter = el.designator.replace(/^\d+/, '') || el.designator;
                            const seatPriceINR = el.displayPrice ?? (el.currency === 'INR' ? el.price : convertToINR(el.price, el.currency));

                            return (
                              <button
                                key={el.designator}
                                type="button"
                                className={seatClass}
                                data-seat={el.designator}
                                aria-label={`Seat ${el.designator}${seatPriceINR > 0 ? ` (+₹${formatINR(seatPriceINR)})` : ''}`}
                                disabled={!isAvailable}
                                title={
                                  !isAvailable
                                    ? `Seat ${el.designator} is occupied`
                                    : `Seat ${el.designator}${
                                        seatPriceINR > 0 ? ` (+₹${formatINR(seatPriceINR)})` : ' (Included)'
                                      }`
                                }
                                id={`seat-${el.designator}`}
                                onClick={() => handleDuffelSeatClick(el, currentSegmentId)}
                              >
                                <span className="seat-letter">{colLetter}</span>
                                {seatPriceINR > 0 && (
                                  <span className="ss-seat-price-badge">
                                    +₹{formatINR(seatPriceINR)}
                                  </span>
                                )}
                              </button>
                            );
                          })}
                        </div>
                      ))}
                    </div>
                  ))}
                </div>
              ) : (
                /* MOCK SEAT MAP RENDERING (Offline fallback) */
                <div className="ss-mock-cabin">
                  <div className="ss-column-headers">
                    <span className="ss-row-num-header"></span>
                    <span className="ss-col-label">A</span>
                    <span className="ss-col-label">B</span>
                    <span className="ss-aisle-gap">AISLE</span>
                    <span className="ss-col-label">C</span>
                    <span className="ss-col-label">D</span>
                  </div>

                  <div className="ss-rows">
                    {Array.from({ length: TOTAL_ROWS }, (_, rowIndex) => {
                      const rowNum = rowIndex + 1;
                      return (
                        <div key={rowNum} className="ss-row">
                          <span className="ss-row-num">{String(rowNum).padStart(2, '0')}</span>
                          {SEAT_COLUMNS.map((col, colIndex) => {
                            const seatLabel = `${rowNum}${col}`;
                            const isBooked = UNAVAILABLE_SEATS.includes(seatLabel);
                            const isSelected = selectedSeats.includes(seatLabel);

                            let seatClass = 'ss-seat available';
                            if (isBooked) seatClass = 'ss-seat booked';
                            else if (isSelected) seatClass = 'ss-seat selected';

                            return (
                              <div key={seatLabel} style={{ display: 'contents' }}>
                                {colIndex === 2 && <span className="ss-aisle-gap" aria-hidden="true"></span>}
                                <button
                                  type="button"
                                  className={seatClass}
                                  data-seat={seatLabel}
                                  aria-label={isBooked ? `Seat ${seatLabel} already booked` : `Seat ${seatLabel}`}
                                  disabled={isBooked}
                                  title={isBooked ? 'Seat already booked' : `Select seat ${seatLabel}`}
                                  id={`seat-${seatLabel}`}
                                  onClick={() => handleMockSeatClick(seatLabel)}
                                >
                                  {col}
                                </button>
                              </div>
                            );
                          })}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Sticky / Clear Summary Tray */}
            <div className="ss-selected-display glass-panel">
              <div className="ss-tray-left">
                <span className="ss-tray-label">
                  <Icon name="armchair" size={16} /> Selected Seats:
                </span>
                {selectedSeats.length > 0 ? (
                  <div className="ss-pills-list">
                    {selectedSeatObjects.length > 0
                      ? selectedSeatObjects.map((seatObj, i) => (
                          <span key={`${seatObj.segmentId || 'seg'}-${seatObj.designator}-${i}`} className="ss-seat-pill-active">
                            Passenger {i + 1}: <strong>{seatObj.designator}</strong>
                            {seatObj.price > 0 && (
                              <span className="pill-fee">
                                (+₹{formatINR(seatObj.price)})
                              </span>
                            )}
                          </span>
                        ))
                      : selectedSeats.map((seat, i) => (
                          <span key={seat} className="ss-seat-pill-active">
                            Passenger {i + 1}: <strong>{seat}</strong>
                          </span>
                        ))}
                  </div>
                ) : (
                  <span className="ss-no-seat-text">
                    No seats selected. Click on available seats in the aircraft map above.
                  </span>
                )}
              </div>

              <div className="ss-tray-right">
                <span className="ss-seat-counter">
                  {selectedSeats.length} of {passengerCount} selected
                </span>
                {totalSeatFee > 0 && (
                  <span className="ss-seat-fee-total">
                    Seat Fees: +₹{formatINR(totalSeatFee)}
                  </span>
                )}
                <span className="ss-seat-grand-total" style={{ fontWeight: 700, color: 'var(--primary-blue, #2563eb)', marginLeft: '12px' }}>
                  Total: ₹{formatINR(grandTotal)}
                </span>
              </div>
            </div>

            {/* Error Message Banner */}
            {errorMsg && (
              <div className="ss-error-msg animate-fade-in" id="ss-error-banner" role="alert">
                <Icon name="alertCircle" size={16} /> {errorMsg}
              </div>
            )}

            {/* Navigation Actions */}
            <div className="fd-actions">
              <button
                type="button"
                className="btn btn-secondary fd-back-action"
                id="ss-back-action-btn"
                onClick={handleBack}
              >
                <Icon name="arrowLeft" size={16} /> Back to Flight Details
              </button>
              <button
                type="button"
                className="btn btn-primary fd-continue-btn"
                id="ss-continue-btn"
                onClick={handleContinue}
              >
                Continue to Traveler Details <Icon name="arrowRight" size={16} />
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export default SeatSelectionPage;
