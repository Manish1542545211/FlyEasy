// Seat Selection Page Module
import { INITIAL_FLIGHTS } from '../data/mockFlights.js';
import { svgIcon } from '../icons.js';
import { navigate } from '../router.js';

const UNAVAILABLE_SEATS = ['1B', '2C', '4A', '5D', '7B', '9C'];
const SEAT_COLUMNS = ['A', 'B', 'C', 'D'];
const TOTAL_ROWS = 10;

export function renderSeatSelectionPage(container, { params, searchParams }) {
  const flightId = params.id;
  const flight = INITIAL_FLIGHTS.find((f) => f.id === flightId);

  const from = searchParams.get('from') || '';
  const to = searchParams.get('to') || '';
  const departDate = searchParams.get('departDate') || '';
  const passengers = searchParams.get('passengers') || '1';
  const cabinClass = searchParams.get('cabinClass') || 'Economy';
  const passengerCount = Number(passengers);

  let selectedSeats = [];
  let errorMsg = '';

  const handleBack = () => {
    const qs = new URLSearchParams({ from, to, departDate, passengers, cabinClass }).toString();
    navigate(`/flights/${flightId}?${qs}`);
  };

  const handleContinue = () => {
    if (selectedSeats.length !== passengerCount) {
      errorMsg = `Please select exactly ${passengerCount} seat${passengerCount > 1 ? 's' : ''}.`;
      render();
      return;
    }
    const qs = new URLSearchParams({
      flightId,
      seats: selectedSeats.join(','),
      from,
      to,
      departDate,
      passengers,
      cabinClass,
    }).toString();
    navigate(`/passenger-details?${qs}`);
  };

  // Guard: flight not found
  if (!flight) {
    container.innerHTML = `
      <div class="seat-selection-page animate-fade-in">
        <div class="fd-not-found glass-panel">
          ${svgIcon('plane', { size: 48 })}
          <h2>Flight Not Found</h2>
          <p>The selected flight could not be found. Please go back and try again.</p>
          <button type="button" class="btn btn-primary" id="ss-not-found-back-btn">
            ${svgIcon('arrowLeft', { size: 16 })} Back to Search
          </button>
        </div>
      </div>
    `;
    const backBtn = container.querySelector('#ss-not-found-back-btn');
    if (backBtn) backBtn.onclick = () => navigate('/book');
    return;
  }

  function handleSeatClick(seatLabel) {
    if (UNAVAILABLE_SEATS.includes(seatLabel)) return;

    if (selectedSeats.includes(seatLabel)) {
      selectedSeats = selectedSeats.filter((s) => s !== seatLabel);
      errorMsg = '';
      render();
      return;
    }

    if (selectedSeats.length >= passengerCount) {
      errorMsg = `You can only select ${passengerCount} seat${passengerCount > 1 ? 's' : ''}.`;
      render();
      return;
    }

    selectedSeats.push(seatLabel);
    errorMsg = '';
    render();
  }

  function render() {
    container.innerHTML = `
      <div class="seat-selection-page animate-fade-in">
        <!-- Breadcrumb -->
        <div class="fd-breadcrumb">
          <div class="fd-breadcrumb-inner">
            <button type="button" class="fd-back-btn" id="ss-breadcrumb-back-btn">
              ${svgIcon('arrowLeft', { size: 16 })} Back to Flight Details
            </button>
            <div class="fd-breadcrumb-path">
              <span>Search</span>
              ${svgIcon('chevronRight', { size: 14 })}
              <span>Results</span>
              ${svgIcon('chevronRight', { size: 14 })}
              <span>Details</span>
              ${svgIcon('chevronRight', { size: 14 })}
              <span class="fd-breadcrumb-active">Seat Selection</span>
            </div>
          </div>
        </div>

        <div class="ss-container">
          <!-- Page Heading -->
          <h1 class="ss-page-title">
            Select Your Seat${passengerCount > 1 ? 's' : ''}
          </h1>
          ${passengerCount > 1 ? `
            <p class="ss-passenger-hint">
              Please select <strong>${passengerCount} seats</strong> for ${passengerCount} passengers.
            </p>
          ` : ''}

          <!-- Flight Summary -->
          <div class="ss-flight-summary glass-panel">
            <div class="ss-summary-left">
              <span class="ss-airline-logo">${flight.logo || '✈️'}</span>
              <div>
                <strong class="ss-airline-name">${flight.airline}</strong>
                <span class="ss-flight-num">${flight.flightNumber}</span>
              </div>
            </div>
            <div class="ss-summary-right">
              <span class="ss-route">
                ${svgIcon('mapPin', { size: 14 })}
                ${flight.fromCity} (${flight.from})
                <span class="ss-route-arrow">→</span>
                ${flight.toCity} (${flight.to})
              </span>
              <span class="ss-time">${flight.departureTime} — ${flight.arrivalTime}</span>
            </div>
          </div>

          <!-- Seat Legend -->
          <div class="ss-legend">
            <div class="ss-legend-item">
              <span class="ss-legend-box available"></span>
              <span>Available</span>
            </div>
            <div class="ss-legend-item">
              <span class="ss-legend-box selected"></span>
              <span>Selected</span>
            </div>
            <div class="ss-legend-item">
              <span class="ss-legend-box booked"></span>
              <span>Booked</span>
            </div>
          </div>

          <!-- Airplane Seat Map -->
          <div class="ss-airplane glass-panel">
            <!-- Cockpit visual -->
            <div class="ss-cockpit">
              ${svgIcon('plane', { size: 28 })}
              <span>Front</span>
            </div>

            <!-- Column headers -->
            <div class="ss-column-headers">
              <span class="ss-row-num-header"></span>
              <span class="ss-col-label">A</span>
              <span class="ss-col-label">B</span>
              <span class="ss-aisle-gap"></span>
              <span class="ss-col-label">C</span>
              <span class="ss-col-label">D</span>
            </div>

            <!-- Seat rows -->
            <div class="ss-rows">
              ${Array.from({ length: TOTAL_ROWS }, (_, rowIndex) => {
                const rowNum = rowIndex + 1;
                return `
                  <div class="ss-row">
                    <span class="ss-row-num">${String(rowNum).padStart(2, '0')}</span>
                    ${SEAT_COLUMNS.map((col, colIndex) => {
                      const seatLabel = `${rowNum}${col}`;
                      const isBooked = UNAVAILABLE_SEATS.includes(seatLabel);
                      const isSelected = selectedSeats.includes(seatLabel);

                      let seatClass = 'ss-seat available';
                      if (isBooked) seatClass = 'ss-seat booked';
                      else if (isSelected) seatClass = 'ss-seat selected';

                      return `
                        ${colIndex === 2 ? '<span class="ss-aisle-gap"></span>' : ''}
                        <button
                          type="button"
                          class="${seatClass}"
                          data-seat="${seatLabel}"
                          ${isBooked ? 'disabled' : ''}
                          title="${isBooked ? 'Seat already booked' : `Select seat ${seatLabel}`}"
                          id="seat-${seatLabel}"
                        >
                          ${col}
                        </button>
                      `;
                    }).join('')}
                  </div>
                `;
              }).join('')}
            </div>
          </div>

          <!-- Selected Seats Display -->
          <div class="ss-selected-display glass-panel">
            ${selectedSeats.length > 0 ? `
              <p class="ss-selected-text">
                Selected Seat${selectedSeats.length > 1 ? 's' : ''}: 
                ${selectedSeats.map((seat, i) => `
                  <strong class="ss-seat-highlight">
                    ${seat}${i < selectedSeats.length - 1 ? ', ' : ''}
                  </strong>
                `).join('')}
                <span class="ss-seat-count">
                  (${selectedSeats.length} / ${passengerCount})
                </span>
              </p>
            ` : `
              <p class="ss-no-seat-text">
                No seat selected yet. Click on a seat above to choose.
              </p>
            `}
          </div>

          <!-- Error Message -->
          ${errorMsg ? `
            <div class="ss-error-msg animate-fade-in" id="ss-error-banner">
              ${svgIcon('alertCircle', { size: 16 })} ${errorMsg}
            </div>
          ` : ''}

          <!-- Actions -->
          <div class="fd-actions">
            <button type="button" class="btn btn-secondary fd-back-action" id="ss-back-action-btn">
              ${svgIcon('arrowLeft', { size: 16 })} Back to Flight Details
            </button>
            <button
              type="button"
              class="btn btn-primary fd-continue-btn"
              id="ss-continue-btn"
            >
              Continue ${svgIcon('arrowRight', { size: 16 })}
            </button>
          </div>
        </div>
      </div>
    `;

    // Hook buttons
    const breadcrumbBackBtn = container.querySelector('#ss-breadcrumb-back-btn');
    if (breadcrumbBackBtn) breadcrumbBackBtn.onclick = handleBack;

    const backActionBtn = container.querySelector('#ss-back-action-btn');
    if (backActionBtn) backActionBtn.onclick = handleBack;

    const continueBtn = container.querySelector('#ss-continue-btn');
    if (continueBtn) continueBtn.onclick = handleContinue;

    // Hook seat click buttons
    const seatButtons = container.querySelectorAll('.ss-seat');
    seatButtons.forEach((btn) => {
      btn.onclick = () => {
        const seat = btn.getAttribute('data-seat');
        handleSeatClick(seat);
      };
    });
  }

  render();
}
