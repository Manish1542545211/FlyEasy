import { useState } from 'react';
import Icon from './icons/Icon.jsx';
import AirportSelector from './AirportSelector.jsx';
import { todayISO } from '../utils/format.js';

/**
 * Modern India-focused flight search form.
 *
 * Uses searchable airport/city selector across all Indian airports.
 * Preserves all original IDs, form names, validation rules, and callback signatures.
 */
export function SearchForm({
  onSearch,
  initialFrom = '',
  initialTo = '',
  initialDepartDate = '',
  initialReturnDate = '',
  initialPassengers = null,
  initialCabinClass = '',
} = {}) {
  const todayStr = todayISO();

  const [tripType, setTripType] = useState(initialReturnDate ? 'round-trip' : 'one-way');
  const [from, setFrom] = useState(initialFrom ? initialFrom.toUpperCase() : '');
  const [to, setTo] = useState(initialTo ? initialTo.toUpperCase() : '');
  const [departDate, setDepartDate] = useState(initialDepartDate || '');
  const [returnDate, setReturnDate] = useState(initialReturnDate || '');
  const [passengers, setPassengers] = useState(initialPassengers ? String(initialPassengers) : '1');
  const [cabinClass, setCabinClass] = useState(initialCabinClass || 'Economy');
  const [errorMsg, setErrorMsg] = useState('');
  const [isSwapping, setIsSwapping] = useState(false);

  function handleSwap() {
    setIsSwapping(true);
    setTimeout(() => setIsSwapping(false), 300);
    const prevFrom = from;
    setFrom(to);
    setTo(prevFrom);
    setErrorMsg('');
  }

  function handleSubmit(event) {
    event.preventDefault();
    setErrorMsg('');

    if (!from) {
      setErrorMsg('Please select an origin city.');
      return;
    }
    if (!to) {
      setErrorMsg('Please select a destination city.');
      return;
    }
    if (from.toUpperCase() === to.toUpperCase()) {
      setErrorMsg('Origin and destination cannot be the same.');
      return;
    }
    if (!departDate) {
      setErrorMsg('Please select a departure date.');
      return;
    }
    if (tripType === 'round-trip' && !returnDate) {
      setErrorMsg('Please select a return date.');
      return;
    }
    if (tripType === 'round-trip' && returnDate < departDate) {
      setErrorMsg('Return date must be on or after departure date.');
      return;
    }
    if (!passengers) {
      setErrorMsg('Please select the number of passengers.');
      return;
    }
    if (!cabinClass) {
      setErrorMsg('Please select a cabin class.');
      return;
    }

    if (onSearch) {
      onSearch({
        from: from.toUpperCase(),
        to: to.toUpperCase(),
        departDate,
        returnDate: tripType === 'round-trip' ? returnDate : null,
        tripType,
        passengers: Number(passengers),
        cabinClass,
      });
    }
  }

  return (
    <div className="search-form-card glass-panel">
      {/* Top Header / Trip Type Pills */}
      <div className="search-card-topbar">
        <div className="trip-tabs" role="tablist" aria-label="Trip Type">
          <button
            type="button"
            role="tab"
            aria-selected={tripType === 'one-way'}
            className={`tab-btn${tripType === 'one-way' ? ' active' : ''}`}
            id="tab-one-way"
            onClick={() => setTripType('one-way')}
          >
            <Icon name="arrowRight" size={14} /> One Way
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tripType === 'round-trip'}
            className={`tab-btn${tripType === 'round-trip' ? ' active' : ''}`}
            id="tab-round-trip"
            onClick={() => setTripType('round-trip')}
          >
            <Icon name="arrowRightLeft" size={14} /> Round Trip
          </button>
        </div>

        <div className="search-top-hint">
          <span className="live-rates-badge">
            <span className="pulse-dot"></span> Live Flight Search
          </span>
        </div>
      </div>

      {errorMsg && (
        <div className="form-error-banner animate-fade-in" id="form-error-banner" role="alert">
          <Icon name="alertCircle" size={16} />
          <span>{errorMsg}</span>
        </div>
      )}

      <form className="flight-form" id="flight-search-inner-form" noValidate onSubmit={handleSubmit}>
        <div className="form-grid">
          {/* Origin & Destination Group with Searchable Airport Selector */}
          <div className="route-selection-pod">
            <AirportSelector
              id="from-city"
              name="from"
              label="Origin"
              icon="planeTakeoff"
              value={from}
              onChange={(code) => {
                setFrom(code);
                setErrorMsg('');
              }}
              otherValue={to}
              placeholder="Search origin city / airport"
              hasError={Boolean(errorMsg && (!from || from === to))}
            />

            <div className="swap-btn-wrap">
              <button
                type="button"
                className={`swap-btn${isSwapping ? ' spinning' : ''}`}
                id="swap-cities-btn"
                title="Swap origin and destination"
                aria-label="Swap origin and destination"
                onClick={handleSwap}
              >
                <Icon name="arrowRightLeft" size={18} />
              </button>
            </div>

            <AirportSelector
              id="to-city"
              name="to"
              label="Destination"
              icon="planeLanding"
              value={to}
              onChange={(code) => {
                setTo(code);
                setErrorMsg('');
              }}
              otherValue={from}
              placeholder="Search destination city / airport"
              hasError={Boolean(errorMsg && (!to || from === to))}
            />
          </div>

          {/* Dates & Passengers Row */}
          <div className="dates-pax-grid">
            <div className="form-group date-field">
              <label htmlFor="depart-date">
                <Icon name="calendar" className="field-icon" size={15} /> Departure Date
              </label>
              <input
                type="date"
                id="depart-date"
                name="departDate"
                value={departDate}
                min={todayStr}
                className="form-control"
                required
                onChange={(event) => {
                  setDepartDate(event.target.value);
                  setErrorMsg('');
                }}
              />
            </div>

            {tripType === 'round-trip' && (
              <div className="form-group date-field animate-fade-in">
                <label htmlFor="return-date">
                  <Icon name="calendar" className="field-icon" size={15} /> Return Date
                </label>
                <input
                  type="date"
                  id="return-date"
                  name="returnDate"
                  value={returnDate}
                  min={departDate || todayStr}
                  className="form-control"
                  required
                  onChange={(event) => {
                    setReturnDate(event.target.value);
                    setErrorMsg('');
                  }}
                />
              </div>
            )}

            <div className="form-group pax-cabin-group">
              <label htmlFor="passengers">
                <Icon name="users" className="field-icon" size={15} /> Passengers &amp; Cabin
              </label>
              <div className="multi-field-row">
                <select
                  id="passengers"
                  name="passengers"
                  className="form-control"
                  required
                  value={passengers}
                  onChange={(event) => {
                    setPassengers(event.target.value);
                    setErrorMsg('');
                  }}
                >
                  <option value="" disabled>
                    Passengers
                  </option>
                  {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((count) => (
                    <option key={count} value={String(count)}>
                      {count} {count === 1 ? 'Passenger' : 'Passengers'}
                    </option>
                  ))}
                </select>

                <select
                  id="cabin-class"
                  name="cabinClass"
                  className="form-control"
                  required
                  value={cabinClass}
                  onChange={(event) => {
                    setCabinClass(event.target.value);
                    setErrorMsg('');
                  }}
                >
                  <option value="" disabled>
                    Cabin Class
                  </option>
                  <option value="Economy">Economy</option>
                  <option value="Premium Economy">Premium Economy</option>
                  <option value="Business">Business</option>
                  <option value="First">First Class</option>
                </select>
              </div>
            </div>
          </div>
        </div>

        <div className="form-submit-row">
          <button
            type="submit"
            className="btn btn-primary btn-lg btn-search-submit"
            id="search-flights-submit-btn"
          >
            <Icon name="search" className="btn-icon" size={18} /> Search Flights
          </button>
        </div>
      </form>
    </div>
  );
}

export default SearchForm;
