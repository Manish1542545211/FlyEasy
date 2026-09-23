import { renderSearchForm } from '../components/searchForm.js';
import { svgIcon } from '../icons.js';
import { navigate } from '../router.js';

export function renderBookPage(container, context) {
  const searchParams = context?.searchParams;

  const initialFrom = searchParams?.get('from') || '';
  const initialTo = searchParams?.get('to') || '';
  const initialDepartDate = searchParams?.get('departDate') || '';
  const initialPassengers = searchParams?.get('passengers') ? Number(searchParams.get('passengers')) : null;
  const initialCabinClass = searchParams?.get('cabinClass') || '';

  const handleSearchSubmit = (params) => {
    const qs = new URLSearchParams({
      from: params.from,
      to: params.to,
      departDate: params.departDate,
      passengers: params.passengers,
      cabinClass: params.cabinClass,
    }).toString();
    navigate(`/results?${qs}`);
  };

  const handleQuickRoute = (fromCode, toCode) => {
    const qs = new URLSearchParams({
      from: fromCode,
      to: toCode,
      departDate: new Date().toISOString().split('T')[0],
      passengers: 1,
      cabinClass: 'Economy',
    }).toString();
    navigate(`/results?${qs}`);
  };

  container.innerHTML = `
    <div class="book-page animate-fade-in">
      <div class="page-banner glass-panel">
        <div class="banner-container">
          <div class="banner-text">
            <span class="kicker">Search Flights</span>
            <h1>Book a Flight</h1>
            <p>Enter your route and travel dates to find available flights</p>
          </div>
        </div>
      </div>

      <div class="book-container">
        <div class="quick-routes-bar glass-panel">
          <span class="quick-routes-label">
            ${svgIcon('sparkles', { size: 14 })} Popular Routes:
          </span>
          <div class="chips-wrap">
            <button type="button" class="chip-btn" data-from="DEL" data-to="BOM">
              Delhi ➔ Mumbai
            </button>
            <button type="button" class="chip-btn" data-from="BOM" data-to="DEL">
              Mumbai ➔ Delhi
            </button>
            <button type="button" class="chip-btn" data-from="DEL" data-to="BLR">
              Delhi ➔ Bangalore
            </button>
            <button type="button" class="chip-btn" data-from="BLR" data-to="DEL">
              Bangalore ➔ Delhi
            </button>
            <button type="button" class="chip-btn" data-from="BOM" data-to="BLR">
              Mumbai ➔ Bangalore
            </button>
            <button type="button" class="chip-btn" data-from="BLR" data-to="BOM">
              Bangalore ➔ Mumbai
            </button>
          </div>
        </div>

        <div class="book-search-wrap" id="book-search-form-mount"></div>
      </div>
    </div>
  `;

  container.querySelectorAll('.chip-btn').forEach((chip) => {
    chip.onclick = () => {
      const from = chip.getAttribute('data-from');
      const to = chip.getAttribute('data-to');
      handleQuickRoute(from, to);
    };
  });

  const formMount = container.querySelector('#book-search-form-mount');
  if (formMount) {
    const formElement = renderSearchForm({
      onSearch: handleSearchSubmit,
      initialFrom,
      initialTo,
      initialDepartDate,
      initialPassengers,
      initialCabinClass,
    });
    formMount.appendChild(formElement);
  }
}
