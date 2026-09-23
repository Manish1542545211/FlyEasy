import { svgIcon } from '../icons.js';

export function renderFlightCard(flight, onSelectFlight) {
  const card = document.createElement('div');
  card.className = `flight-card glass-panel hover-lift ${flight.isRecommended ? 'flight-card-recommended' : ''}`;

  card.innerHTML = `
    ${flight.isRecommended ? `
      <div class="recommendation-badge-strip">
        <div class="rec-left">
          ${svgIcon('sparkles', { size: 14, className: 'sparkle-icon' })}
          <span class="rec-title">Recommended for You</span>
          <span class="rec-score-pill">${flight.matchScore}% Match</span>
        </div>
        <span class="rec-reason-text">${flight.matchReason}</span>
      </div>
    ` : ''}

    <div class="flight-card-header">
      <div class="airline-info">
        <span class="airline-logo">${flight.logo || '✈️'}</span>
        <div>
          <h3 class="airline-name">${flight.airline}</h3>
          <span class="flight-num">${flight.flightNumber} • ${flight.aircraft}</span>
        </div>
      </div>

      <div class="flight-stops-badge">
        ${flight.stops}
      </div>
    </div>

    <div class="flight-card-body">
      <div class="time-block departure">
        <span class="time-large">${flight.departureTime}</span>
        <span class="city-code">${flight.from}</span>
        <span class="city-name">${flight.fromCity}</span>
      </div>

      <div class="route-visual">
        <span class="duration-text">
          ${svgIcon('clock', { size: 12 })} ${flight.duration}
        </span>
        <div class="route-line-wrap">
          <div class="route-dot start"></div>
          <div class="route-line">
            ${svgIcon('plane', { className: 'plane-on-line', size: 14 })}
          </div>
          <div class="route-dot end"></div>
        </div>
        <span class="route-type-label">${flight.stops === 'Non-stop' ? 'Non-Stop' : flight.stops || 'Direct'}</span>
      </div>

      <div class="time-block arrival">
        <span class="time-large">${flight.arrivalTime}</span>
        <span class="city-code">${flight.to}</span>
        <span class="city-name">${flight.toCity}</span>
      </div>

      <div class="price-action-block">
        <div class="price-tag">
          <span class="price-curr">₹</span>
          <span class="price-val">${flight.price.toLocaleString('en-IN')}</span>
          <span class="price-per">/ seat</span>
        </div>

        <span class="seats-tag">
          ${svgIcon('userCheck', { size: 12 })} ${flight.seatsAvailable} seats left
        </span>

        <button
          type="button"
          class="btn btn-primary btn-select-flight"
          id="select-flight-${flight.id}"
        >
          Select Flight ${svgIcon('arrowRight', { size: 16 })}
        </button>
      </div>
    </div>
  `;

  const selectBtn = card.querySelector(`#select-flight-${flight.id}`);
  if (selectBtn && onSelectFlight) {
    selectBtn.onclick = () => onSelectFlight(flight);
  }

  return card;
}
