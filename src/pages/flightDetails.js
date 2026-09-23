// Flight Details Page Module
import { INITIAL_FLIGHTS } from '../data/mockFlights.js';
import { svgIcon } from '../icons.js';
import { navigate } from '../router.js';

export function renderFlightDetailsPage(container, { params, searchParams }) {
  const flightId = params.id;
  const flight = INITIAL_FLIGHTS.find((f) => f.id === flightId);

  const from = searchParams.get('from') || '';
  const to = searchParams.get('to') || '';
  const departDate = searchParams.get('departDate') || '';
  const passengers = Number(searchParams.get('passengers')) || 1;
  const cabinClass = searchParams.get('cabinClass') || 'Economy';

  const handleBack = () => {
    const qs = new URLSearchParams({ from, to, departDate, passengers, cabinClass }).toString();
    navigate(`/results?${qs}`);
  };

  const handleContinue = () => {
    const qs = new URLSearchParams({ from, to, departDate, passengers, cabinClass }).toString();
    navigate(`/seat-selection/${flight.id}?${qs}`);
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return 'Not selected';
    const d = new Date(dateStr + 'T00:00:00');
    return d.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  };

  // Guard: flight not found
  if (!flight) {
    container.innerHTML = `
      <div class="flight-details-page animate-fade-in">
        <div class="fd-not-found glass-panel">
          ${svgIcon('plane', { size: 48 })}
          <h2>Flight Not Found</h2>
          <p>The flight you selected could not be found. Please return to the results page.</p>
          <button type="button" class="btn btn-primary" id="fd-not-found-back-btn">
            ${svgIcon('arrowLeft', { size: 16 })} Back to Search Results
          </button>
        </div>
      </div>
    `;
    const backBtn = container.querySelector('#fd-not-found-back-btn');
    if (backBtn) backBtn.onclick = handleBack;
    return;
  }

  // Multiplier based on cabin class
  let multiplier = 1;
  if (cabinClass === 'Business') multiplier = 1.8;
  else if (cabinClass === 'First') multiplier = 2.5;

  const pricePerSeat = Math.round(flight.price * multiplier);
  const totalPrice = pricePerSeat * passengers;

  const baggageInfo = {
    Economy: { cabin: flight.cabinBaggage || '7 kg', checkIn: flight.checkInBaggage || '15 kg', fare: 'Standard Economy' },
    Business: { cabin: '15 kg', checkIn: '25 kg', fare: 'Business Class' },
    First: { cabin: '20 kg', checkIn: '35 kg', fare: 'First Class' },
  };
  const baggage = baggageInfo[cabinClass] || baggageInfo.Economy;
  const isNonStop = flight.stops === 'Non-stop';

  container.innerHTML = `
    <div class="flight-details-page animate-fade-in">
      <!-- Breadcrumb -->
      <div class="fd-breadcrumb">
        <div class="fd-breadcrumb-inner">
          <button type="button" class="fd-back-btn" id="fd-back-to-results-btn">
            ${svgIcon('arrowLeft', { size: 16 })} Back to Search Results
          </button>
          <div class="fd-breadcrumb-path">
            <span>Search</span>
            ${svgIcon('chevronRight', { size: 14 })}
            <span>Flight Results</span>
            ${svgIcon('chevronRight', { size: 14 })}
            <span class="fd-breadcrumb-active">Flight Details</span>
          </div>
        </div>
      </div>

      <div class="fd-container">
        <!-- 1. FLIGHT & DEPARTURE / ARRIVAL SUMMARY -->
        <section class="fd-section">
          <div class="fd-card glass-panel" id="fd-flight-summary">
            <div class="fd-card-header">
              <div class="fd-airline-row">
                <span class="fd-airline-logo">${flight.logo || '✈️'}</span>
                <div>
                  <h2 class="fd-airline-name">${flight.airline}</h2>
                  <span class="fd-flight-meta">${flight.flightNumber} &bull; ${flight.aircraft || 'Commercial Jet'}</span>
                </div>
              </div>
              <div class="fd-stops-pill ${isNonStop ? 'nonstop' : 'hasstop'}">
                ${flight.stops}
              </div>
            </div>

            <div class="fd-summary-grid">
              <div class="fd-summary-item">
                <span class="fd-label">${svgIcon('mapPin', { size: 13 })} From</span>
                <span class="fd-value">${flight.fromCity} (${flight.from})</span>
              </div>
              <div class="fd-summary-item">
                <span class="fd-label">${svgIcon('mapPin', { size: 13 })} To</span>
                <span class="fd-value">${flight.toCity} (${flight.to})</span>
              </div>
              <div class="fd-summary-item">
                <span class="fd-label">${svgIcon('calendar', { size: 13 })} Departure Date</span>
                <span class="fd-value">${formatDate(departDate)}</span>
              </div>
              <div class="fd-summary-item">
                <span class="fd-label">${svgIcon('clock', { size: 13 })} Duration</span>
                <span class="fd-value">${flight.duration}</span>
              </div>
              <div class="fd-summary-item">
                <span class="fd-label">${svgIcon('users', { size: 13 })} Passengers</span>
                <span class="fd-value">${passengers} Passenger${passengers > 1 ? 's' : ''}</span>
              </div>
              <div class="fd-summary-item">
                <span class="fd-label">${svgIcon('armchair', { size: 13 })} Cabin Class</span>
                <span class="fd-value">${cabinClass}</span>
              </div>
            </div>
          </div>
        </section>

        <!-- 2. JOURNEY & ITINERARY -->
        <section class="fd-section">
          <h3 class="fd-section-title">Journey &amp; Itinerary</h3>
          <div class="fd-card glass-panel fd-itinerary" id="fd-itinerary">
            <!-- Origin -->
            <div class="fd-itin-stop">
              <div class="fd-itin-time">${flight.departureTime}</div>
              <div class="fd-itin-city">
                <span class="fd-itin-code">${flight.from}</span>
                <span class="fd-itin-cityname">${flight.fromCity}</span>
              </div>
            </div>

            <!-- Route line -->
            <div class="fd-itin-line-wrap">
              <div class="fd-itin-line">
                <span class="fd-itin-dot"></span>
                <div class="fd-itin-connector">
                  ${svgIcon('plane', { className: 'fd-itin-plane-icon', size: 16 })}
                  <span class="fd-itin-duration">${flight.duration}</span>
                  ${!isNonStop && flight.layover ? `
                    <span class="fd-itin-stop-badge">
                      ${svgIcon('info', { size: 12 })} ${flight.layover}
                    </span>
                  ` : ''}
                </div>
                <span class="fd-itin-dot end"></span>
              </div>
            </div>

            <!-- Destination -->
            <div class="fd-itin-stop end">
              <div class="fd-itin-time">${flight.arrivalTime}</div>
              <div class="fd-itin-city">
                <span class="fd-itin-code">${flight.to}</span>
                <span class="fd-itin-cityname">${flight.toCity}</span>
              </div>
            </div>
          </div>
        </section>

        <!-- 3. BAGGAGE INFORMATION -->
        <section class="fd-section">
          <h3 class="fd-section-title">Baggage Allowance</h3>
          <div class="fd-card glass-panel fd-baggage-grid" id="fd-fare-baggage">
            <div class="fd-baggage-item">
              <div class="fd-baggage-icon">${svgIcon('shoppingBag', { size: 22 })}</div>
              <div>
                <span class="fd-label">Cabin Baggage</span>
                <span class="fd-value">${baggage.cabin} per person</span>
              </div>
            </div>
            <div class="fd-baggage-item">
              <div class="fd-baggage-icon">${svgIcon('luggage', { size: 22 })}</div>
              <div>
                <span class="fd-label">Check-in Baggage</span>
                <span class="fd-value">${baggage.checkIn} per person</span>
              </div>
            </div>
            <div class="fd-baggage-item">
              <div class="fd-baggage-icon">${svgIcon('tag', { size: 22 })}</div>
              <div>
                <span class="fd-label">Fare Type</span>
                <span class="fd-value">${baggage.fare}</span>
              </div>
            </div>
          </div>
        </section>

        <!-- 4. AMENITIES -->
        ${flight.amenities && flight.amenities.length > 0 ? `
          <section class="fd-section">
            <h3 class="fd-section-title">In-Flight Amenities</h3>
            <div class="fd-card glass-panel fd-amenities-card">
              <div class="fd-amenities-list">
                ${flight.amenities.map((item) => `
                  <div class="fd-amenity-badge">
                    ${svgIcon('checkCircle2', { className: 'amenity-check', size: 16 })}
                    <span>${item}</span>
                  </div>
                `).join('')}
              </div>
            </div>
          </section>
        ` : ''}

        <!-- 5. PRICE BREAKDOWN -->
        <section class="fd-section">
          <h3 class="fd-section-title">Price Details</h3>
          <div class="fd-card glass-panel fd-price-card" id="fd-price-summary">
            <div class="fd-price-rows">
              <div class="fd-price-row">
                <span>Base Fare (${cabinClass})</span>
                <span>₹${pricePerSeat.toLocaleString('en-IN')} / seat</span>
              </div>
              ${passengers > 1 ? `
                <div class="fd-price-row">
                  <span>Passengers</span>
                  <span>&times; ${passengers}</span>
                </div>
              ` : ''}
              <div class="fd-price-row">
                <span>Taxes &amp; Airport Fees</span>
                <span class="fd-price-included">Included</span>
              </div>
              <div class="fd-price-row fd-price-total">
                <span>Total Amount</span>
                <span class="fd-total-amount">₹${totalPrice.toLocaleString('en-IN')}</span>
              </div>
            </div>
            <p class="fd-price-note">
              ${svgIcon('checkCircle2', { size: 13 })} All taxes and surcharges included. No hidden convenience fees.
            </p>
          </div>
        </section>

        <!-- 6. ACTIONS: BACK & CONTINUE -->
        <div class="fd-actions">
          <button type="button" class="btn btn-secondary fd-back-action" id="fd-back-action-btn">
            ${svgIcon('arrowLeft', { size: 16 })} Back to Search Results
          </button>
          <button
            type="button"
            class="btn btn-primary fd-continue-btn"
            id="fd-continue-btn"
          >
            Continue ${svgIcon('arrowRight', { size: 16 })}
          </button>
        </div>
      </div>
    </div>
  `;

  const backBreadcrumbBtn = container.querySelector('#fd-back-to-results-btn');
  if (backBreadcrumbBtn) backBreadcrumbBtn.onclick = handleBack;

  const backActionBtn = container.querySelector('#fd-back-action-btn');
  if (backActionBtn) backActionBtn.onclick = handleBack;

  const continueBtn = container.querySelector('#fd-continue-btn');
  if (continueBtn) continueBtn.onclick = handleContinue;
}
