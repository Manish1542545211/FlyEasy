import { useNavigate, useSearchParams } from 'react-router';
import Icon from '../components/icons/Icon.jsx';
import SearchForm from '../components/SearchForm.jsx';
import { POPULAR_ROUTES } from '../data/siteContent.js';
import { readSearchParams, buildSearchQuery } from '../utils/queryParams.js';
import { todayISO } from '../utils/format.js';

export function BookPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { from, to, departDate, returnDate, passengers, cabinClass } = readSearchParams(searchParams);

  function handleSearch(params) {
    const queryString = buildSearchQuery({
      from: params.from,
      to: params.to,
      departDate: params.departDate,
      returnDate: params.returnDate,
      tripType: params.tripType,
      passengers: params.passengers,
      cabinClass: params.cabinClass,
    });
    navigate(`/results?${queryString}`);
  }

  function handleQuickRoute(fromCode, toCode) {
    const queryString = buildSearchQuery({
      from: fromCode,
      to: toCode,
      departDate: todayISO(),
      passengers: 1,
      cabinClass: 'Economy',
    });
    navigate(`/results?${queryString}`);
  }

  return (
    <div className="book-page animate-fade-in">
      <div className="book-container">
        <h1 className="sr-only">Book a Flight</h1>
        {/* Quick routes bar */}
        <div className="quick-routes-bar glass-panel">
          <div className="quick-routes-header">
            <span className="quick-routes-label">
              <Icon name="sparkles" size={15} /> Popular Domestic Routes:
            </span>
            <span className="quick-routes-subtext">Click to load live offers</span>
          </div>
          <div className="chips-wrap">
            {POPULAR_ROUTES.map((route) => (
              <button
                key={`${route.from}-${route.to}`}
                type="button"
                className="chip-btn"
                data-from={route.from}
                data-to={route.to}
                onClick={() => handleQuickRoute(route.from, route.to)}
              >
                <span className="chip-route-codes">{route.from} ➔ {route.to}</span>
                <span className="chip-route-name">{route.label.replace(' ➔ ', ' to ')}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Flight search form mount */}
        <div className="book-search-wrap" id="book-search-form-mount">
          <SearchForm
            onSearch={handleSearch}
            initialFrom={from}
            initialTo={to}
            initialDepartDate={departDate}
            initialReturnDate={returnDate}
            initialPassengers={passengers}
            initialCabinClass={cabinClass}
          />
        </div>
      </div>
    </div>
  );
}

export default BookPage;
