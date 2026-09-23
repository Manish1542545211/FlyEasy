import { CITIES, INITIAL_FLIGHTS } from '../data/mockFlights.js';
import { renderFlightCard } from '../components/flightCard.js';
import { svgIcon } from '../icons.js';
import { navigate } from '../router.js';
import { getPreferences } from '../state/preferences.js';

export function renderResultsPage(container, { searchParams }) {
  const from = searchParams.get('from') || 'DEL';
  const to = searchParams.get('to') || 'BOM';
  const departDate = searchParams.get('departDate') || new Date().toISOString().split('T')[0];
  const passengers = Number(searchParams.get('passengers')) || 1;
  const cabinClass = searchParams.get('cabinClass') || 'Economy';

  const userPrefs = getPreferences();
  const hasUserPrefs = userPrefs && userPrefs.configured;

  let filterStops = 'ALL';
  let sortBy = hasUserPrefs ? 'PERSONALIZED' : 'CHEAPEST';

  const originCityObj = CITIES.find((c) => c.code === from);
  const destCityObj = CITIES.find((c) => c.code === to);

  const formatDate = (dateStr) => {
    if (!dateStr) return '';
    const d = new Date(dateStr + 'T00:00:00');
    return d.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
  };

  const toMins = (d) => {
    const h = parseInt(d) || 0;
    const m = parseInt(d.split('h')[1]) || 0;
    return h * 60 + m;
  };

  const handleSelectFlight = (flight) => {
    const qs = new URLSearchParams({ from, to, departDate, passengers, cabinClass }).toString();
    navigate(`/flights/${flight.id}?${qs}`);
  };

  function computePersonalizedScores(flightsList) {
    if (flightsList.length === 0) return [];

    const prices = flightsList.map((f) => f.price);
    const minPrice = Math.min(...prices);
    const maxPrice = Math.max(...prices);

    const durations = flightsList.map((f) => toMins(f.duration));
    const minDuration = Math.min(...durations);
    const maxDuration = Math.max(...durations);

    const flightPrefs = userPrefs?.flightPreferences || ['lowestPrice', 'fewerLayovers'];

    let wPrice = 0.25;
    let wDuration = 0.20;
    let wStops = 0.20;
    let wTime = 0.15;
    let wComfort = 0.10;
    let wBaggage = 0.10;

    if (flightPrefs.includes('lowestPrice')) wPrice += 0.20;
    if (flightPrefs.includes('shortestDuration')) wDuration += 0.20;
    if (flightPrefs.includes('fewerLayovers')) wStops += 0.15;
    if (flightPrefs.includes('comfort')) wComfort += 0.15;
    if (flightPrefs.includes('convenientTime')) wTime += 0.15;
    if (flightPrefs.includes('baggageAllowance')) wBaggage += 0.15;

    const totalWeight = wPrice + wDuration + wStops + wTime + wComfort + wBaggage;
    wPrice /= totalWeight;
    wDuration /= totalWeight;
    wStops /= totalWeight;
    wTime /= totalWeight;
    wComfort /= totalWeight;
    wBaggage /= totalWeight;

    const scored = flightsList.map((flight) => {
      const priceScore = maxPrice === minPrice
        ? 100
        : Math.round(100 - ((flight.price - minPrice) / (maxPrice - minPrice)) * 40);

      const durMins = toMins(flight.duration);
      const durationScore = maxDuration === minDuration
        ? 100
        : Math.round(100 - ((durMins - minDuration) / (maxDuration - minDuration)) * 40);

      const stopScore = flight.stops === 'Non-stop' ? 100 : 65;

      let timeScore = 80;
      if (flight.departureTime.includes('AM') && !flight.departureTime.startsWith('12')) {
        timeScore = 95;
      } else if (flight.departureTime.includes('PM') && (flight.departureTime.startsWith('01') || flight.departureTime.startsWith('02') || flight.departureTime.startsWith('03'))) {
        timeScore = 90;
      }

      let comfortScore = 75;
      if (flight.aircraft.includes('787') || flight.aircraft.includes('A321neo')) comfortScore += 15;
      if (flight.amenities && flight.amenities.includes('Wi-Fi')) comfortScore += 10;

      const baggageScore = 90;

      const totalScore = Math.min(
        99,
        Math.round(
          priceScore * wPrice +
          durationScore * wDuration +
          stopScore * wStops +
          timeScore * wTime +
          comfortScore * wComfort +
          baggageScore * wBaggage
        )
      );

      const reasons = [];
      if (flightPrefs.includes('lowestPrice') && flight.price <= minPrice + 400) reasons.push('lowest price');
      if (flightPrefs.includes('fewerLayovers') && flight.stops === 'Non-stop') reasons.push('direct flight');
      if (flightPrefs.includes('shortestDuration') && durMins <= minDuration + 20) reasons.push('fastest travel time');
      if (flightPrefs.includes('comfort') && comfortScore >= 85) reasons.push('high cabin comfort');

      const matchReason = reasons.length > 0
        ? `Recommended because you prioritize ${reasons.join(' and ')}.`
        : `Matches your travel style with ${flight.stops} convenience.`;

      return {
        ...flight,
        matchScore: totalScore,
        matchReason,
        isRecommended: false,
      };
    });

    if (scored.length > 0) {
      let bestIndex = 0;
      let maxScore = -1;
      scored.forEach((f, idx) => {
        if (f.matchScore > maxScore) {
          maxScore = f.matchScore;
          bestIndex = idx;
        }
      });
      scored[bestIndex].isRecommended = true;
    }

    return scored;
  }

  function getFilteredAndSortedFlights() {
    const rawMatches = INITIAL_FLIGHTS.filter((flight) => {
      const matchesRoute = flight.from === from && flight.to === to;
      if (!matchesRoute) return false;
      if (filterStops === 'NONSTOP') return flight.stops === 'Non-stop';
      if (filterStops === '1STOP') return flight.stops === '1 Stop';
      return true;
    });

    const scoredFlights = computePersonalizedScores(rawMatches);

    return scoredFlights.sort((a, b) => {
      if (sortBy === 'PERSONALIZED') return b.matchScore - a.matchScore;
      if (sortBy === 'CHEAPEST') return a.price - b.price;
      if (sortBy === 'EXPENSIVE') return b.price - a.price;
      if (sortBy === 'DURATION') return toMins(a.duration) - toMins(b.duration);
      return 0;
    });
  }

  function render() {
    const matchingFlights = getFilteredAndSortedFlights();

    const backQs = new URLSearchParams({ from, to, departDate, passengers, cabinClass }).toString();

    container.innerHTML = `
      <div class="results-page animate-fade-in">
        <div class="fd-breadcrumb">
          <div class="fd-breadcrumb-inner" style="max-width: 1100px;">
            <button type="button" class="fd-back-btn" id="modify-search-back-btn">
              ${svgIcon('arrowLeft', { size: 16 })} Modify Search
            </button>
            <div class="fd-breadcrumb-path">
              <span>Search</span>
              ${svgIcon('chevronRight', { size: 14 })}
              <span class="fd-breadcrumb-active">Flight Results</span>
            </div>
          </div>
        </div>

        <div class="book-container">
          <div class="results-route-summary glass-panel">
            <div class="route-summary-main">
              <span class="route-summary-city">
                ${svgIcon('mapPin', { size: 15 })}
                ${originCityObj?.name || from}
              </span>
              <span class="route-summary-arrow">➔</span>
              <span class="route-summary-city">
                ${svgIcon('mapPin', { size: 15 })}
                ${destCityObj?.name || to}
              </span>
            </div>
            <div class="route-summary-meta">
              <span>${svgIcon('calendar', { size: 13 })} ${formatDate(departDate)}</span>
              <span>${svgIcon('users', { size: 13 })} ${passengers} Passenger${passengers > 1 ? 's' : ''}</span>
              <span>${svgIcon('armchair', { size: 13 })} ${cabinClass}</span>
            </div>
          </div>

          <div class="results-header-bar glass-panel">
            <div class="results-count">
              ${svgIcon('plane', { className: 'plane-icon', size: 18 })}
              <span>
                ${matchingFlights.length > 0 ? `
                  <strong>${matchingFlights.length}</strong> flight${matchingFlights.length > 1 ? 's' : ''} found for
                  <strong>${from} ➔ ${to}</strong>
                  ${sortBy === 'PERSONALIZED' && hasUserPrefs ? `<span class="prefs-active-note">${svgIcon('sparkles', { size: 12 })} Sorted by your preferences</span>` : ''}
                ` : `
                  No flights found for this route.
                `}
              </span>
            </div>

            <div class="filter-controls">
              <div class="control-item">
                <label for="stops-filter">
                  ${svgIcon('slidersHorizontal', { size: 14 })} Stops:
                </label>
                <select id="stops-filter" class="select-sm">
                  <option value="ALL" ${filterStops === 'ALL' ? 'selected' : ''}>All</option>
                  <option value="NONSTOP" ${filterStops === 'NONSTOP' ? 'selected' : ''}>Non-stop</option>
                  <option value="1STOP" ${filterStops === '1STOP' ? 'selected' : ''}>1 Stop</option>
                </select>
              </div>

              <div class="control-item">
                <label for="sort-by">
                  ${svgIcon('filter', { size: 14 })} Sort:
                </label>
                <select id="sort-by" class="select-sm">
                  <option value="PERSONALIZED" ${sortBy === 'PERSONALIZED' ? 'selected' : ''}>✨ Personalized</option>
                  <option value="CHEAPEST" ${sortBy === 'CHEAPEST' ? 'selected' : ''}>Cheapest</option>
                  <option value="EXPENSIVE" ${sortBy === 'EXPENSIVE' ? 'selected' : ''}>Most Expensive</option>
                  <option value="DURATION" ${sortBy === 'DURATION' ? 'selected' : ''}>Shortest Duration</option>
                </select>
              </div>
            </div>
          </div>

          <div class="flights-list-wrap" id="flights-list-wrap">
            ${matchingFlights.length === 0 ? `
              <div class="no-flights-state glass-panel">
                <div class="no-flights-icon">
                  ${svgIcon('searchX', { size: 48 })}
                </div>
                <h3>No flights found</h3>
                <p>
                  No flights are available from
                  <strong>${originCityObj?.name || from}</strong> to
                  <strong>${destCityObj?.name || to}</strong> with the selected filters.
                </p>
                <button type="button" class="btn btn-primary" id="no-flights-modify-btn">
                  ${svgIcon('arrowLeft', { size: 16 })} Modify Search
                </button>
              </div>
            ` : ''}
          </div>
        </div>
      </div>
    `;

    container.querySelector('#modify-search-back-btn').onclick = () => navigate(`/book?${backQs}`);

    const noFlightsBtn = container.querySelector('#no-flights-modify-btn');
    if (noFlightsBtn) noFlightsBtn.onclick = () => navigate(`/book?${backQs}`);

    container.querySelector('#stops-filter').onchange = (e) => {
      filterStops = e.target.value;
      render();
    };

    container.querySelector('#sort-by').onchange = (e) => {
      sortBy = e.target.value;
      render();
    };

    if (matchingFlights.length > 0) {
      const listWrap = container.querySelector('#flights-list-wrap');
      matchingFlights.forEach((flight) => {
        const card = renderFlightCard(flight, handleSelectFlight);
        listWrap.appendChild(card);
      });
    }
  }

  render();
}
