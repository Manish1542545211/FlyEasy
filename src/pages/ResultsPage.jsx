import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import Icon from '../components/icons/Icon.jsx';
import Breadcrumb from '../components/Breadcrumb.jsx';
import FlightCard from '../components/FlightCard.jsx';
import { getCities, searchFlights, verifyOffer } from '../services/flightsService.js';
import { filterIndianDomesticFlights } from '../utils/indianAirlines.js';
import { filterAndSortFlights } from '../features/booking/personalizedRanking.js';
import { usePreferences } from '../context/PreferencesContext.jsx';
import { buildSearchQuery, readResultsParams } from '../utils/queryParams.js';
import { formatShortDate, pluralizePassengers, toMins } from '../utils/format.js';

export function ResultsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { preferences, hasConfiguredPreferences } = usePreferences();
  const { from, to, departDate, returnDate, tripType, passengers, cabinClass } = readResultsParams(searchParams);

  // Filter & Sort State
  const [filterStops, setFilterStops] = useState('ALL');
  const [filterAirline, setFilterAirline] = useState('ALL');
  const [filterDepTime, setFilterDepTime] = useState('ALL');
  const [maxPriceFilter, setMaxPriceFilter] = useState(null);
  const [sortBy, setSortBy] = useState(hasConfiguredPreferences ? 'PERSONALIZED' : 'CHEAPEST');

  const [flights, setFlights] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState(null);
  const [verifyingId, setVerifyingId] = useState(null);
  const [verificationError, setVerificationError] = useState(null);

  const cities = getCities();
  const originCityObj = cities.find((c) => c.code === from);
  const destCityObj = cities.find((c) => c.code === to);

  const fetchFlightData = useCallback(async (signal) => {
    if (!from || !to) {
      setFlights([]);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setErrorMessage(null);

    const result = await searchFlights({
      from,
      to,
      departDate,
      returnDate,
      tripType,
      passengers,
      cabinClass,
    });

    if (signal?.aborted) return;

    if (result.success) {
      setFlights(result.flights || []);
      setErrorMessage(null);
    } else {
      setFlights([]);
      setErrorMessage(result.message || 'Unable to retrieve flights for this route.');
    }
    setIsLoading(false);
  }, [from, to, departDate, returnDate, tripType, passengers, cabinClass]);

  useEffect(() => {
    const controller = new AbortController();
    fetchFlightData(controller.signal);
    return () => controller.abort();
  }, [fetchFlightData]);

  // Unique airlines for filter dropdown
  const availableAirlines = useMemo(() => {
    const list = Array.from(new Set(flights.map((f) => f.airline).filter(Boolean)));
    return list.sort();
  }, [flights]);

  // Min and max price in the current results
  const { minPrice, maxPrice } = useMemo(() => {
    if (!flights.length) return { minPrice: 0, maxPrice: 10000 };
    const prices = flights.map((f) => f.price);
    return { minPrice: Math.min(...prices), maxPrice: Math.max(...prices) };
  }, [flights]);

  // Base sorted & ranked flights from personalized ranking module
  const baseRankedFlights = useMemo(
    () =>
      filterAndSortFlights({
        flights,
        from,
        to,
        filterStops,
        sortBy: sortBy === 'EARLIEST' ? 'CHEAPEST' : sortBy,
        userPrefs: preferences,
      }),
    [flights, from, to, filterStops, sortBy, preferences]
  );

  // Apply secondary filters (Airline, Departure Time, Max Price, Earliest Sort)
  const matchingFlights = useMemo(() => {
    let result = [...baseRankedFlights];

    // Airline filter
    if (filterAirline !== 'ALL') {
      result = result.filter((f) => f.airline === filterAirline);
    }

    // Departure time filter
    if (filterDepTime !== 'ALL') {
      result = result.filter((f) => {
        const timeStr = f.departureTime || '';
        const isPM = timeStr.includes('PM');
        const [hourStr] = timeStr.split(':');
        let hour = parseInt(hourStr, 10);
        if (isPM && hour !== 12) hour += 12;
        if (!isPM && hour === 12) hour = 0;

        if (filterDepTime === 'MORNING') return hour < 12;
        if (filterDepTime === 'AFTERNOON') return hour >= 12 && hour < 18;
        if (filterDepTime === 'EVENING') return hour >= 18;
        return true;
      });
    }

    // Max price filter
    if (maxPriceFilter !== null) {
      result = result.filter((f) => f.price <= maxPriceFilter);
    }

    // Earliest departure sort
    if (sortBy === 'EARLIEST') {
      result.sort((a, b) => {
        const parseMinutes = (tStr) => {
          if (!tStr) return 0;
          const isPM = tStr.includes('PM');
          const [hStr, mStr] = tStr.replace(/[^\d:]/g, '').split(':');
          let h = parseInt(hStr, 10) || 0;
          const m = parseInt(mStr, 10) || 0;
          if (isPM && h !== 12) h += 12;
          if (!isPM && h === 12) h = 0;
          return h * 60 + m;
        };
        return parseMinutes(a.departureTime) - parseMinutes(b.departureTime);
      });
    }

    return result;
  }, [baseRankedFlights, filterAirline, filterDepTime, maxPriceFilter, sortBy]);

  const backQs = buildSearchQuery({ from, to, departDate, returnDate, tripType, passengers, cabinClass });

  async function handleSelectFlight(flight) {
    const offerId = flight.offerId || flight.id;
    setVerificationError(null);

    // If it's a real Duffel offer (starts with "off_"), verify live offer & price with backend
    if (offerId && String(offerId).startsWith('off_')) {
      setVerifyingId(flight.id);
      const verifyResult = await verifyOffer(offerId, { cabinClass });
      setVerifyingId(null);

      if (!verifyResult.success) {
        setVerificationError(
          verifyResult.message ||
            'This flight offer has expired or is no longer available. Please select another flight or refresh the search.'
        );
        return;
      }

      // Verified! Continue to Flight Details page with verified flight
      const qs = buildSearchQuery({ from, to, departDate, returnDate, tripType, passengers, cabinClass });
      navigate(`/flights/${encodeURIComponent(verifyResult.flight.id)}?${qs}`);
      return;
    }

    // Fallback for mock flights
    const qs = buildSearchQuery({ from, to, departDate, returnDate, tripType, passengers, cabinClass });
    navigate(`/flights/${flight.id}?${qs}`);
  }

  function handleModifySearch() {
    navigate(`/book?${backQs}`);
  }

  function handleResetFilters() {
    setFilterStops('ALL');
    setFilterAirline('ALL');
    setFilterDepTime('ALL');
    setMaxPriceFilter(null);
    setSortBy('CHEAPEST');
  }

  return (
    <div className="results-page animate-fade-in">
      <Breadcrumb
        wide
        backLabel="Modify Search"
        backId="modify-search-back-btn"
        onBack={handleModifySearch}
        steps={['Search']}
        active="Flight Results"
      />

      <div className="book-container">
        {/* Internal test mode indicator (hidden from normal customer booking UI) */}
        <div className="test-inventory-notice-banner glass-panel dev-only" style={{ display: 'none' }} aria-hidden="true">
          <div className="notice-icon-wrap">
            <Icon name="info" size={16} />
          </div>
          <div className="notice-text-content">
            <span className="notice-headline">Connected Duffel Test Environment</span>
            <span className="notice-subtext">
              Flight schedules, seat maps, and fares are provided by the Duffel test sandbox. Bookings and cancellations are safely processed in test mode without real currency charges.
            </span>
          </div>
        </div>

        {/* Route Summary Bar */}
        <div className="results-route-summary glass-panel">
          <div className="route-summary-main">
            <div className="route-summary-city origin">
              <span className="summary-iata">{from}</span>
              <span className="summary-city-name">{originCityObj?.city || originCityObj?.name || from}</span>
            </div>
            <div className="route-summary-connector">
              <span className="summary-arrow">{tripType === 'round-trip' ? '⇄' : '➔'}</span>
              <span className="summary-trip-badge">{tripType === 'round-trip' ? 'Round Trip' : 'One Way'}</span>
            </div>
            <div className="route-summary-city destination">
              <span className="summary-iata">{to}</span>
              <span className="summary-city-name">{destCityObj?.city || destCityObj?.name || to}</span>
            </div>
          </div>
          <div className="route-summary-meta">
            <span className="meta-item">
              <Icon name="calendar" size={14} /> Depart: {formatShortDate(departDate)}
            </span>
            {tripType === 'round-trip' && returnDate && (
              <span className="meta-item">
                <Icon name="calendar" size={14} /> Return: {formatShortDate(returnDate)}
              </span>
            )}
            <span className="meta-item">
              <Icon name="users" size={14} /> {pluralizePassengers(passengers)}
            </span>
            <span className="meta-item">
              <Icon name="armchair" size={14} /> {cabinClass}
            </span>
            <button
              type="button"
              className="btn btn-secondary btn-sm btn-modify-inline"
              onClick={handleModifySearch}
            >
              <Icon name="slidersHorizontal" size={13} /> Change
            </button>
          </div>
        </div>

        {/* Marketplace Filter & Sorting Toolbar */}
        <div className="results-header-bar glass-panel">
          <div className="results-count">
            <Icon name="plane" className="plane-icon" size={18} />
            <span>
              {isLoading ? (
                'Connecting to Duffel Flights API...'
              ) : errorMessage ? (
                'Search could not be completed'
              ) : flights.length === 0 ? (
                'No flights available for this route/date.'
              ) : matchingFlights.length > 0 ? (
                <>
                  <strong>{matchingFlights.length}</strong> flight
                  {matchingFlights.length > 1 ? 's' : ''} available
                  {sortBy === 'PERSONALIZED' && hasConfiguredPreferences && (
                    <span className="prefs-active-note">
                      <Icon name="sparkles" size={12} /> Ranked by your preferences
                    </span>
                  )}
                </>
              ) : (
                'No flights match the selected filters.'
              )}
            </span>
          </div>

          <div className="filter-controls">
            {/* Stops Filter */}
            <div className="control-item">
              <label htmlFor="stops-filter">
                <Icon name="slidersHorizontal" size={13} /> Stops:
              </label>
              <select
                id="stops-filter"
                className="select-sm"
                value={filterStops}
                disabled={isLoading || Boolean(errorMessage)}
                onChange={(e) => setFilterStops(e.target.value)}
              >
                <option value="ALL">All Stops</option>
                <option value="NONSTOP">Non-stop only</option>
                <option value="1STOP">1 Stop max</option>
              </select>
            </div>

            {/* Airline Filter */}
            {availableAirlines.length > 1 && (
              <div className="control-item">
                <label htmlFor="airline-filter">
                  <Icon name="plane" size={13} /> Airline:
                </label>
                <select
                  id="airline-filter"
                  className="select-sm"
                  value={filterAirline}
                  disabled={isLoading || Boolean(errorMessage)}
                  onChange={(e) => setFilterAirline(e.target.value)}
                >
                  <option value="ALL">All Airlines ({availableAirlines.length})</option>
                  {availableAirlines.map((airline) => (
                    <option key={airline} value={airline}>
                      {airline}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* Departure Time Filter */}
            <div className="control-item">
              <label htmlFor="dep-time-filter">
                <Icon name="clock" size={13} /> Time:
              </label>
              <select
                id="dep-time-filter"
                className="select-sm"
                value={filterDepTime}
                disabled={isLoading || Boolean(errorMessage)}
                onChange={(e) => setFilterDepTime(e.target.value)}
              >
                <option value="ALL">Any Time</option>
                <option value="MORNING">Morning (Before 12 PM)</option>
                <option value="AFTERNOON">Afternoon (12–6 PM)</option>
                <option value="EVENING">Evening (After 6 PM)</option>
              </select>
            </div>

            {/* Sort Selector */}
            <div className="control-item">
              <label htmlFor="sort-by">
                <Icon name="filter" size={13} /> Sort:
              </label>
              <select
                id="sort-by"
                className="select-sm"
                value={sortBy}
                disabled={isLoading || Boolean(errorMessage)}
                onChange={(e) => setSortBy(e.target.value)}
              >
                <option value="PERSONALIZED">✨ Recommended</option>
                <option value="CHEAPEST">Cheapest First</option>
                <option value="DURATION">Fastest Travel Time</option>
                <option value="EARLIEST">Earliest Departure</option>
                <option value="EXPENSIVE">Highest Fare</option>
              </select>
            </div>
          </div>
        </div>

        {/* Flight Cards / Loading / Error / Empty Content */}
        <div className="flights-list-wrap" id="flights-list-wrap">
          {isLoading ? (
            <div className="loading-card glass-panel text-center animate-fade-in" style={{ margin: '30px auto' }}>
              <div className="ai-orb-pulse">
                <Icon name="plane" size={32} />
              </div>
              <h3 className="loading-title">Searching Flights...</h3>
              <p className="loading-subtitle">
                Connecting to Duffel Flights API for schedules from{' '}
                <strong>{originCityObj?.name || from}</strong> to <strong>{destCityObj?.name || to}</strong>
              </p>
              <div className="loading-bar-wrap">
                <div className="loading-bar-progress"></div>
              </div>
              <div className="skeleton-cards-preview">
                <div className="skeleton-card"></div>
                <div className="skeleton-card"></div>
              </div>
            </div>
          ) : errorMessage ? (
            <div className="no-flights-state glass-panel animate-fade-in" id="flights-error-banner" role="alert">
              <div className="no-flights-icon" style={{ color: '#ef4444' }}>
                <Icon name="alertCircle" size={48} />
              </div>
              <h3>Unable to load flights</h3>
              <p>{errorMessage}</p>
              <div style={{ display: 'flex', gap: '12px', justifyContent: 'center', marginTop: '16px' }}>
                <button
                  type="button"
                  className="btn btn-secondary"
                  id="error-retry-btn"
                  onClick={() => fetchFlightData()}
                >
                  <Icon name="rotateCw" size={16} /> Try Again
                </button>
                <button
                  type="button"
                  className="btn btn-primary"
                  id="error-modify-btn"
                  onClick={handleModifySearch}
                >
                  <Icon name="arrowLeft" size={16} /> Modify Search
                </button>
              </div>
            </div>
          ) : flights.length === 0 ? (
            <div className="no-flights-state glass-panel animate-fade-in" id="no-flights-found-banner">
              <div className="no-flights-icon">
                <Icon name="searchX" size={48} />
              </div>
              <h3>No Indian domestic flights available</h3>
              <p className="no-flights-note">
                No flights available for this route/date.
              </p>
              <p>
                No scheduled flights from verified Indian domestic carriers (e.g. IndiGo, Air India, Air India Express, Akasa Air, SpiceJet, Alliance Air, Star Air) were found between <strong>{originCityObj?.city || originCityObj?.name || from} ({from})</strong> and{' '}
                <strong>{destCityObj?.city || destCityObj?.name || to} ({to})</strong> on this date.
              </p>
              <div style={{ display: 'flex', gap: '12px', justifyContent: 'center', marginTop: '16px' }}>
                <button
                  type="button"
                  className="btn btn-primary"
                  id="no-flights-modify-btn"
                  onClick={handleModifySearch}
                >
                  <Icon name="arrowLeft" size={16} /> Modify Search
                </button>
              </div>
            </div>
          ) : matchingFlights.length === 0 ? (
            <div className="no-flights-state glass-panel animate-fade-in" id="no-flights-filtered-banner">
              <div className="no-flights-icon">
                <Icon name="searchX" size={48} />
              </div>
              <h3>No flights found with current filters</h3>
              <p>
                No flights from <strong>{originCityObj?.city || originCityObj?.name || from}</strong> to{' '}
                <strong>{destCityObj?.city || destCityObj?.name || to}</strong> match your active filters.
              </p>
              <div style={{ display: 'flex', gap: '12px', justifyContent: 'center', marginTop: '16px' }}>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={handleResetFilters}
                >
                  <Icon name="rotateCw" size={15} /> Reset Filters
                </button>
                <button
                  type="button"
                  className="btn btn-primary"
                  id="no-filtered-modify-btn"
                  onClick={handleModifySearch}
                >
                  <Icon name="arrowLeft" size={16} /> Modify Search
                </button>
              </div>
            </div>
          ) : (
            <>
              {verificationError && (
                <div
                  className="form-error-banner animate-fade-in"
                  id="verification-error-banner"
                  style={{ marginBottom: '20px' }}
                  role="alert"
                >
                  <Icon name="alertCircle" size={18} />
                  <span>{verificationError}</span>
                </div>
              )}
              {matchingFlights.map((flight) => (
                <FlightCard
                  key={flight.id}
                  flight={flight}
                  isVerifying={verifyingId === flight.id}
                  onSelect={handleSelectFlight}
                  passengerCount={Number(passengers) || 1}
                />
              ))}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export default ResultsPage;
