// Chaos Mode Page Module — Travel Disruption Resolver
import { svgIcon } from '../icons.js';
import { navigate } from '../router.js';
import { INITIAL_FLIGHTS } from '../data/mockFlights.js';
import { getBookings } from '../state/bookings.js';

export function renderChaosPage(container, { searchParams }) {
  const queryFlightId = searchParams.get('flightId');
  const allBookings = getBookings();
  const matchedBooking = queryFlightId ? allBookings.find((b) => b.flightId === queryFlightId) : (allBookings[0] || null);

  // Default disrupted flight context
  const currentFlight = matchedBooking || {
    id: 'FE-101',
    flightNumber: '6E-204',
    airline: 'IndiGo Express',
    from: 'DEL',
    fromCity: 'Delhi',
    to: 'BOM',
    toCity: 'Mumbai',
    departureTime: '11:30 AM',
    arrivalTime: '01:45 PM',
    seatNumber: '14B',
    price: 4650,
    checkInBaggage: '15 kg',
  };

  let state = {
    activeScenario: 'A', // 'A' (Missed) | 'B' (Delayed) | 'C' (Seat) | 'D' (Baggage)
    // Scenario B state
    scenarioBChoice: null, // 'keep' | 'alt' | 'nearby'
    // Scenario C state
    selectedSeat: null,
    seatChanged: false,
    // Scenario D state
    extraBaggageKg: 10,
    baggageAdded: false,
    // AI advice state
    aiAdvice: null,
    loadingAi: false,
  };

  // Find actual alternatives from mockFlights dataset
  const sameRouteFlights = INITIAL_FLIGHTS.filter(
    (f) => f.from === currentFlight.from && f.to === currentFlight.to && f.flightNumber !== currentFlight.flightNumber
  );

  // Cheapest alternative
  const cheapestAlternative = sameRouteFlights.length > 0
    ? [...sameRouteFlights].sort((a, b) => a.price - b.price)[0]
    : INITIAL_FLIGHTS[0];

  // Earliest alternative
  const earliestAlternative = sameRouteFlights.length > 0 ? sameRouteFlights[0] : INITIAL_FLIGHTS[1];

  function calculateFareDiff(newPrice) {
    const diff = newPrice - currentFlight.price;
    return diff > 0 ? `+₹${diff.toLocaleString('en-IN')}` : `₹0 (Free Rebooking)`;
  }

  function render() {
    container.innerHTML = `
      <div class="chaos-page animate-fade-in">
        <!-- Hero Header -->
        <div class="chaos-hero glass-panel">
          <div class="chaos-hero-inner">
            <div class="hero-badge amber">
              ${svgIcon('alertTriangle', { size: 16 })}
              <span>Travel Disruption Resolver</span>
            </div>
            <h1 class="chaos-title">Chaos <span class="gradient-text">Mode</span></h1>
            <p class="chaos-subtitle">
              Missed flight? 45-minute delay? Bumped seat? Extra baggage? 
              FlyEasy takes the stress out of travel disruptions with deterministic solutions and intelligent guidance.
            </p>
          </div>
        </div>

        <div class="chaos-container">
          <!-- Scenario Tabs / Switcher -->
          <div class="scenario-tabs-bar glass-panel">
            <button 
              type="button" 
              class="scenario-tab ${state.activeScenario === 'A' ? 'active' : ''}" 
              data-scenario="A"
            >
              <span class="tab-code">Scenario A</span>
              <span class="tab-label">Missed Flight</span>
            </button>

            <button 
              type="button" 
              class="scenario-tab ${state.activeScenario === 'B' ? 'active' : ''}" 
              data-scenario="B"
            >
              <span class="tab-code">Scenario B</span>
              <span class="tab-label">Flight Delayed (45 min)</span>
            </button>

            <button 
              type="button" 
              class="scenario-tab ${state.activeScenario === 'C' ? 'active' : ''}" 
              data-scenario="C"
            >
              <span class="tab-code">Scenario C</span>
              <span class="tab-label">Seat Unavailable</span>
            </button>

            <button 
              type="button" 
              class="scenario-tab ${state.activeScenario === 'D' ? 'active' : ''}" 
              data-scenario="D"
            >
              <span class="tab-code">Scenario D</span>
              <span class="tab-label">Additional Baggage</span>
            </button>
          </div>

          <!-- Scenario Content Area -->
          <div class="scenario-workspace mt-4">
            ${renderActiveScenario()}
          </div>
        </div>
      </div>
    `;

    bindEvents();
  }

  function renderActiveScenario() {
    if (state.activeScenario === 'A') {
      return renderScenarioA();
    } else if (state.activeScenario === 'B') {
      return renderScenarioB();
    } else if (state.activeScenario === 'C') {
      return renderScenarioC();
    } else {
      return renderScenarioD();
    }
  }

  // ================= SCENARIO A: MISSED FLIGHT =================
  function renderScenarioA() {
    return `
      <div class="scenario-card glass-panel animate-fade-in">
        <div class="scenario-alert-header red">
          <div class="alert-icon-wrap">
            ${svgIcon('alertCircle', { size: 28 })}
          </div>
          <div>
            <h2 class="alert-headline">You missed your flight.</h2>
            <p class="alert-subline">
              Flight <strong>${currentFlight.airline} (${currentFlight.flightNumber})</strong> from 
              <strong>${currentFlight.fromCity} ➔ ${currentFlight.toCity}</strong> departed without you.
            </p>
          </div>
        </div>

        <div class="scenario-body mt-4">
          <h3 class="scenario-section-heading">What are your options?</h3>
          <p class="section-subtext">
            Deterministic search in available flights for the next 24 hours on this route:
          </p>

          <div class="alternatives-grid mt-3">
            <!-- Earliest Alternative -->
            <div class="alt-flight-card glass-panel hover-lift">
              <div class="alt-card-badge blue">
                ${svgIcon('clock', { size: 14 })} EARLIEST ALTERNATIVE
              </div>
              <div class="alt-flight-info">
                <h4>${earliestAlternative.airline}</h4>
                <span class="alt-num">${earliestAlternative.flightNumber} • ${earliestAlternative.aircraft}</span>
              </div>
              <div class="alt-times-row">
                <div>
                  <span class="alt-time">${earliestAlternative.departureTime}</span>
                  <span class="alt-city">${earliestAlternative.from}</span>
                </div>
                <div class="alt-arrow">➔</div>
                <div>
                  <span class="alt-time">${earliestAlternative.arrivalTime}</span>
                  <span class="alt-city">${earliestAlternative.to}</span>
                </div>
              </div>
              <div class="alt-cost-row">
                <span class="alt-cost-label">Additional estimated cost:</span>
                <span class="alt-cost-val">${calculateFareDiff(earliestAlternative.price)}</span>
              </div>
              <button 
                type="button" 
                class="btn btn-primary btn-full mt-3"
                data-rebook-id="${earliestAlternative.id}"
              >
                ${svgIcon('arrowRight', { size: 16 })} Rebook Earliest Flight
              </button>
            </div>

            <!-- Cheapest Alternative -->
            <div class="alt-flight-card glass-panel hover-lift">
              <div class="alt-card-badge green">
                ${svgIcon('dollarSign', { size: 14 })} CHEAPEST ALTERNATIVE
              </div>
              <div class="alt-flight-info">
                <h4>${cheapestAlternative.airline}</h4>
                <span class="alt-num">${cheapestAlternative.flightNumber} • ${cheapestAlternative.aircraft}</span>
              </div>
              <div class="alt-times-row">
                <div>
                  <span class="alt-time">${cheapestAlternative.departureTime}</span>
                  <span class="alt-city">${cheapestAlternative.from}</span>
                </div>
                <div class="alt-arrow">➔</div>
                <div>
                  <span class="alt-time">${cheapestAlternative.arrivalTime}</span>
                  <span class="alt-city">${cheapestAlternative.to}</span>
                </div>
              </div>
              <div class="alt-cost-row">
                <span class="alt-cost-label">Additional estimated cost:</span>
                <span class="alt-cost-val">${calculateFareDiff(cheapestAlternative.price)}</span>
              </div>
              <button 
                type="button" 
                class="btn btn-secondary btn-full mt-3"
                data-rebook-id="${cheapestAlternative.id}"
              >
                ${svgIcon('arrowRight', { size: 16 })} Rebook Cheapest Flight
              </button>
            </div>
          </div>

          <!-- AI Disruption Advice Box -->
          <div class="ai-disruption-box glass-panel mt-4">
            <div class="ai-box-header">
              ${svgIcon('sparkles', { size: 18 })}
              <h4>FlyEasy AI Disruption Advisor</h4>
            </div>
            <div class="ai-box-content">
              <p>
                <strong>What to do right now at the airport:</strong>
              </p>
              <ul>
                <li>Head to the <strong>${currentFlight.airline}</strong> service desk in Departure Hall T3 immediately.</li>
                <li>Mention you missed your flight due to transit delays; staff frequently invoke the "Flat Tire" standby rule to waive standard cancellation penalties.</li>
                <li>If you checked baggage, alert the luggage ground team to retrieve your bags from the holding carousel.</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  // ================= SCENARIO B: DELAYED FLIGHT =================
  function renderScenarioB() {
    return `
      <div class="scenario-card glass-panel animate-fade-in">
        <div class="scenario-alert-header amber">
          <div class="alert-icon-wrap">
            ${svgIcon('clock', { size: 28 })}
          </div>
          <div>
            <h2 class="alert-headline">Your flight has been delayed by 45 minutes.</h2>
            <p class="alert-subline">
              Flight <strong>${currentFlight.airline} (${currentFlight.flightNumber})</strong> scheduled for 
              <strong>${currentFlight.departureTime}</strong> is now estimated to depart at <strong>12:15 PM</strong>.
            </p>
          </div>
        </div>

        <div class="scenario-body mt-4">
          <h3 class="scenario-section-heading">What would you like to do?</h3>

          <!-- The Three Action Buttons from Doc1 -->
          <div class="scenario-btn-group-row mt-3">
            <button 
              type="button" 
              class="btn ${state.scenarioBChoice === 'alt' ? 'btn-primary' : 'btn-secondary'} btn-lg" 
              id="scen-b-take-alt"
            >
              ${svgIcon('shuffle', { size: 16 })} [ Take Alternative Flight ]
            </button>

            <button 
              type="button" 
              class="btn ${state.scenarioBChoice === 'keep' ? 'btn-primary' : 'btn-secondary'} btn-lg" 
              id="scen-b-keep-curr"
            >
              ${svgIcon('checkCircle2', { size: 16 })} [ Keep Current Flight ]
            </button>

            <button 
              type="button" 
              class="btn ${state.scenarioBChoice === 'nearby' ? 'btn-primary' : 'btn-secondary'} btn-lg" 
              id="scen-b-view-nearby"
            >
              ${svgIcon('mapPin', { size: 16 })} [ View Nearby Flights ]
            </button>
          </div>

          <!-- Dynamic Action Result Area -->
          ${state.scenarioBChoice === 'keep' ? `
            <div class="action-result-box glass-panel animate-fade-in mt-4">
              <div class="result-box-tag green">${svgIcon('checkCircle2', { size: 14 })} Current Flight Retained</div>
              <h4>Boarding Adjusted: 11:45 AM at ${currentFlight.gate || 'Gate 15B'}</h4>
              <p>Your seat ${currentFlight.seatNumber} and checked bags remain confirmed. Here are nearby terminal amenities to enjoy your 45 minutes:</p>
              <div class="amenities-pills mt-2">
                <span class="amenity-pill">${svgIcon('coffee', { size: 14 })} Starbucks Coffee (Near Gate 12)</span>
                <span class="amenity-pill">${svgIcon('zap', { size: 14 })} Device Fast-Charging Hub</span>
                <span class="amenity-pill">${svgIcon('armchair', { size: 14 })} Quiet Lounge Zone</span>
              </div>
            </div>
          ` : ''}

          ${state.scenarioBChoice === 'alt' ? `
            <div class="action-result-box glass-panel animate-fade-in mt-4">
              <div class="result-box-tag blue">${svgIcon('shuffle', { size: 14 })} Immediate Alternative Available</div>
              <h4>${earliestAlternative.airline} (${earliestAlternative.flightNumber}) — Departs ${earliestAlternative.departureTime}</h4>
              <p>Non-stop route to ${earliestAlternative.toCity}. Complimentary transfer eligibility verified.</p>
              <button type="button" class="btn btn-primary btn-sm mt-2" data-rebook-id="${earliestAlternative.id}">
                Confirm Switch to Flight ${earliestAlternative.flightNumber}
              </button>
            </div>
          ` : ''}

          ${state.scenarioBChoice === 'nearby' ? `
            <div class="action-result-box glass-panel animate-fade-in mt-4">
              <div class="result-box-tag gold">${svgIcon('mapPin', { size: 14 })} Upcoming Departures Today</div>
              <div class="nearby-list mt-2">
                ${sameRouteFlights.slice(0, 3).map((f) => `
                  <div class="nearby-flight-row">
                    <span><strong>${f.airline}</strong> (${f.flightNumber})</span>
                    <span>${f.departureTime} ➔ ${f.arrivalTime}</span>
                    <span>₹${f.price.toLocaleString('en-IN')}</span>
                  </div>
                `).join('')}
              </div>
            </div>
          ` : ''}
        </div>
      </div>
    `;
  }

  // ================= SCENARIO C: SEAT UNAVAILABLE =================
  function renderScenarioC() {
    const availableSeats = ['14A', '14C', '15B', '15C', '16A', '16F', '18D'];

    return `
      <div class="scenario-card glass-panel animate-fade-in">
        <div class="scenario-alert-header amber">
          <div class="alert-icon-wrap">
            ${svgIcon('armchair', { size: 28 })}
          </div>
          <div>
            <h2 class="alert-headline">Your selected seat is no longer available.</h2>
            <p class="alert-subline">
              Due to aircraft configuration adjustment, seat <strong>${currentFlight.seatNumber}</strong> is currently reassigned.
            </p>
          </div>
        </div>

        <div class="scenario-body mt-4">
          <h3 class="scenario-section-heading">[ Choose Another Seat ]</h3>
          <p class="section-subtext">
            Select any complimentary replacement seat below (zero additional charge):
          </p>

          <div class="seat-picker-mini glass-panel mt-3">
            <div class="seat-picker-legend">
              <span class="legend-item"><span class="seat-legend-box taken"></span> Original Seat (14B)</span>
              <span class="legend-item"><span class="seat-legend-box available"></span> Free Replacement</span>
              <span class="legend-item"><span class="seat-legend-box selected"></span> Selected</span>
            </div>

            <div class="seats-mini-grid mt-3">
              <div class="mini-seat taken" title="Original seat unavailable">
                14B
                <span class="cross-tag">✕</span>
              </div>
              ${availableSeats.map((seat) => `
                <button 
                  type="button" 
                  class="mini-seat available ${state.selectedSeat === seat ? 'selected' : ''}" 
                  data-seat="${seat}"
                >
                  ${seat}
                </button>
              `).join('')}
            </div>
          </div>

          ${state.selectedSeat ? `
            <div class="action-result-box glass-panel green animate-fade-in mt-3">
              <h4>${svgIcon('checkCircle2', { size: 16 })} New Seat Confirmed: ${state.selectedSeat}</h4>
              <p>Your electronic boarding pass has been automatically updated with seat <strong>${state.selectedSeat}</strong> at no cost.</p>
            </div>
          ` : ''}
        </div>
      </div>
    `;
  }

  // ================= SCENARIO D: ADDITIONAL BAGGAGE =================
  function renderScenarioD() {
    // Deterministic calculation from Doc1: 10kg = ₹850
    // Rate: ₹85 per kg
    const cost = state.extraBaggageKg === 10 ? 850 : state.extraBaggageKg * 85;

    return `
      <div class="scenario-card glass-panel animate-fade-in">
        <div class="scenario-alert-header blue">
          <div class="alert-icon-wrap">
            ${svgIcon('luggage', { size: 28 })}
          </div>
          <div>
            <h2 class="alert-headline">Additional Baggage Calculator</h2>
            <p class="alert-subline">
              Standard allowance included: <strong>${currentFlight.checkInBaggage || '15 kg'}</strong>. Add prepaid weight at discounted airline rates.
            </p>
          </div>
        </div>

        <div class="scenario-body mt-4">
          <div class="baggage-calc-box glass-panel">
            <label class="calc-label">Select extra check-in weight needed:</label>
            <div class="baggage-options-row mt-2">
              ${[5, 10, 15, 20].map((kg) => `
                <button 
                  type="button" 
                  class="baggage-btn ${state.extraBaggageKg === kg ? 'active' : ''}" 
                  data-kg="${kg}"
                >
                  +${kg} kg
                </button>
              `).join('')}
            </div>

            <!-- Doc1 exact specification highlight -->
            <div class="doc1-spec-highlight mt-4">
              <div class="spec-line">
                <span class="spec-label">Additional baggage:</span>
                <span class="spec-val"><strong>${state.extraBaggageKg} kg</strong></span>
              </div>
              <div class="spec-line">
                <span class="spec-label">Additional cost:</span>
                <span class="spec-val price"><strong>₹${cost.toLocaleString('en-IN')}</strong></span>
              </div>
            </div>

            <div class="mt-4">
              <button 
                type="button" 
                class="btn btn-primary btn-lg btn-full" 
                id="add-baggage-confirm-btn"
                ${state.baggageAdded ? 'disabled' : ''}
              >
                ${state.baggageAdded 
                  ? `${svgIcon('checkCircle2', { size: 18 })} +${state.extraBaggageKg}kg Added to Ticket` 
                  : `${svgIcon('plusCircle', { size: 18 })} Add +${state.extraBaggageKg}kg for ₹${cost}`
                }
              </button>
            </div>

            ${state.baggageAdded ? `
              <div class="action-result-box glass-panel green animate-fade-in mt-3">
                <h4>${svgIcon('checkCircle2', { size: 16 })} Baggage Pass Issued!</h4>
                <p>Total Check-in Allowance: <strong>${15 + state.extraBaggageKg} kg</strong>. Present your booking QR code at the bag drop desk.</p>
              </div>
            ` : ''}
          </div>
        </div>
      </div>
    `;
  }

  function bindEvents() {
    // Scenario switcher tabs
    container.querySelectorAll('.scenario-tab').forEach((tab) => {
      tab.onclick = () => {
        state.activeScenario = tab.getAttribute('data-scenario');
        render();
      };
    });

    // Scenario A rebook buttons
    container.querySelectorAll('[data-rebook-id]').forEach((btn) => {
      btn.onclick = () => {
        const flightId = btn.getAttribute('data-rebook-id');
        navigate(`/flights/${flightId}`);
      };
    });

    // Scenario B action buttons
    const btnTakeAlt = container.querySelector('#scen-b-take-alt');
    if (btnTakeAlt) {
      btnTakeAlt.onclick = () => {
        state.scenarioBChoice = 'alt';
        render();
      };
    }
    const btnKeepCurr = container.querySelector('#scen-b-keep-curr');
    if (btnKeepCurr) {
      btnKeepCurr.onclick = () => {
        state.scenarioBChoice = 'keep';
        render();
      };
    }
    const btnViewNearby = container.querySelector('#scen-b-view-nearby');
    if (btnViewNearby) {
      btnViewNearby.onclick = () => {
        state.scenarioBChoice = 'nearby';
        render();
      };
    }

    // Scenario C seat selection
    container.querySelectorAll('.mini-seat.available').forEach((s) => {
      s.onclick = () => {
        state.selectedSeat = s.getAttribute('data-seat');
        render();
      };
    });

    // Scenario D baggage
    container.querySelectorAll('[data-kg]').forEach((btn) => {
      btn.onclick = () => {
        state.extraBaggageKg = Number(btn.getAttribute('data-kg'));
        state.baggageAdded = false;
        render();
      };
    });
    const addBaggageBtn = container.querySelector('#add-baggage-confirm-btn');
    if (addBaggageBtn) {
      addBaggageBtn.onclick = () => {
        state.baggageAdded = true;
        render();
      };
    }
  }

  render();
}
