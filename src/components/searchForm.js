import { CITIES } from '../data/mockFlights.js';
import { svgIcon } from '../icons.js';

export function renderSearchForm({
  onSearch,
  initialFrom = '',
  initialTo = '',
  initialDepartDate = '',
  initialReturnDate = '',
  initialPassengers = null,
  initialCabinClass = '',
} = {}) {
  const container = document.createElement('div');
  container.className = 'search-form-card glass-panel';

  const todayStr = new Date().toISOString().split('T')[0];

  let state = {
    tripType: 'one-way',
    from: initialFrom || '',
    to: initialTo || '',
    departDate: initialDepartDate || '',
    returnDate: initialReturnDate || '',
    passengers: initialPassengers || null,
    cabinClass: initialCabinClass || '',
    errorMsg: '',
  };

  function update() {
    container.innerHTML = `
      <div class="trip-tabs">
        <button
          type="button"
          class="tab-btn ${state.tripType === 'one-way' ? 'active' : ''}"
          id="tab-one-way"
        >
          One Way
        </button>
        <button
          type="button"
          class="tab-btn ${state.tripType === 'round-trip' ? 'active' : ''}"
          id="tab-round-trip"
        >
          Round Trip
        </button>
      </div>

      ${state.errorMsg ? `
        <div class="form-error-banner animate-fade-in" id="form-error-banner">
          ⚠️ ${state.errorMsg}
        </div>
      ` : ''}

      <form class="flight-form" id="flight-search-inner-form">
        <div class="form-grid">
          <div class="form-group">
            <label for="from-city">
              ${svgIcon('planeTakeoff', { className: 'field-icon', size: 16 })} From
            </label>
            <select id="from-city" name="from" class="form-control" required>
              <option value="" disabled ${!state.from ? 'selected' : ''}>Select origin city</option>
              ${CITIES.map((c) => `
                <option value="${c.code}" ${c.code === state.from ? 'selected' : ''}>
                  ${c.name}
                </option>
              `).join('')}
            </select>
          </div>

          <div class="swap-btn-wrap">
            <button
              type="button"
              class="swap-btn"
              id="swap-cities-btn"
              title="Swap origin and destination"
            >
              ${svgIcon('arrowRightLeft', { size: 18 })}
            </button>
          </div>

          <div class="form-group">
            <label for="to-city">
              ${svgIcon('planeLanding', { className: 'field-icon', size: 16 })} To
            </label>
            <select id="to-city" name="to" class="form-control" required>
              <option value="" disabled ${!state.to ? 'selected' : ''}>Select destination city</option>
              ${CITIES.map((c) => `
                <option value="${c.code}" ${c.code === state.to ? 'selected' : ''}>
                  ${c.name}
                </option>
              `).join('')}
            </select>
          </div>

          <div class="form-group">
            <label for="depart-date">
              ${svgIcon('calendar', { className: 'field-icon', size: 16 })} Departure Date
            </label>
            <input
              type="date"
              id="depart-date"
              name="departDate"
              value="${state.departDate}"
              min="${todayStr}"
              class="form-control"
              required
            />
          </div>

          ${state.tripType === 'round-trip' ? `
            <div class="form-group animate-fade-in">
              <label for="return-date">
                ${svgIcon('calendar', { className: 'field-icon', size: 16 })} Return Date
              </label>
              <input
                type="date"
                id="return-date"
                name="returnDate"
                value="${state.returnDate}"
                min="${state.departDate || todayStr}"
                class="form-control"
                required
              />
            </div>
          ` : ''}

          <div class="form-group">
            <label for="passengers">
              ${svgIcon('users', { className: 'field-icon', size: 16 })} Passengers &amp; Class
            </label>
            <div class="multi-field-row">
              <select id="passengers" name="passengers" class="form-control" required>
                <option value="" disabled ${!state.passengers ? 'selected' : ''}>Passengers</option>
                <option value="1" ${state.passengers === 1 ? 'selected' : ''}>1 Passenger</option>
                <option value="2" ${state.passengers === 2 ? 'selected' : ''}>2 Passengers</option>
                <option value="3" ${state.passengers === 3 ? 'selected' : ''}>3 Passengers</option>
                <option value="4" ${state.passengers === 4 ? 'selected' : ''}>4 Passengers</option>
              </select>

              <select id="cabin-class" name="cabinClass" class="form-control" required>
                <option value="" disabled ${!state.cabinClass ? 'selected' : ''}>Cabin Class</option>
                <option value="Economy" ${state.cabinClass === 'Economy' ? 'selected' : ''}>Economy</option>
                <option value="Business" ${state.cabinClass === 'Business' ? 'selected' : ''}>Business</option>
                <option value="First" ${state.cabinClass === 'First' ? 'selected' : ''}>First Class</option>
              </select>
            </div>
          </div>
        </div>

        <div class="form-submit-row">
          <button type="submit" class="btn btn-primary btn-lg btn-search-submit" id="search-flights-submit-btn">
            ${svgIcon('search', { className: 'btn-icon', size: 18 })} Search Flights
          </button>
        </div>
      </form>
    `;

    container.querySelector('#tab-one-way').onclick = () => {
      state.tripType = 'one-way';
      update();
    };

    container.querySelector('#tab-round-trip').onclick = () => {
      state.tripType = 'round-trip';
      update();
    };

    container.querySelector('#from-city').onchange = (e) => {
      state.from = e.target.value;
      state.errorMsg = '';
    };

    container.querySelector('#to-city').onchange = (e) => {
      state.to = e.target.value;
      state.errorMsg = '';
    };

    container.querySelector('#depart-date').onchange = (e) => {
      state.departDate = e.target.value;
    };

    const returnInput = container.querySelector('#return-date');
    if (returnInput) {
      returnInput.onchange = (e) => {
        state.returnDate = e.target.value;
      };
    }

    container.querySelector('#passengers').onchange = (e) => {
      state.passengers = e.target.value ? Number(e.target.value) : null;
      state.errorMsg = '';
    };

    container.querySelector('#cabin-class').onchange = (e) => {
      state.cabinClass = e.target.value;
      state.errorMsg = '';
    };

    container.querySelector('#swap-cities-btn').onclick = () => {
      const temp = state.from;
      state.from = state.to;
      state.to = temp;
      state.errorMsg = '';
      update();
    };

    container.querySelector('#flight-search-inner-form').onsubmit = (e) => {
      e.preventDefault();
      state.errorMsg = '';

      if (!state.from) {
        state.errorMsg = 'Please select an origin city.';
        update();
        return;
      }

      if (!state.to) {
        state.errorMsg = 'Please select a destination city.';
        update();
        return;
      }

      if (state.from === state.to) {
        state.errorMsg = 'Origin and destination cannot be the same.';
        update();
        return;
      }

      if (!state.departDate) {
        state.errorMsg = 'Please select a departure date.';
        update();
        return;
      }

      if (state.tripType === 'round-trip' && !state.returnDate) {
        state.errorMsg = 'Please select a return date.';
        update();
        return;
      }

      if (!state.passengers) {
        state.errorMsg = 'Please select the number of passengers.';
        update();
        return;
      }

      if (!state.cabinClass) {
        state.errorMsg = 'Please select a cabin class.';
        update();
        return;
      }

      if (onSearch) {
        onSearch({
          from: state.from,
          to: state.to,
          departDate: state.departDate,
          returnDate: state.tripType === 'round-trip' ? state.returnDate : null,
          tripType: state.tripType,
          passengers: state.passengers,
          cabinClass: state.cabinClass,
        });
      }
    };
  }

  update();
  return container;
}
