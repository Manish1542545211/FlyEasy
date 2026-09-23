// Make Me a Holiday Page Module — Vacation Itinerary Generator
import { svgIcon } from '../icons.js';
import { getBookings, getBookingById } from '../state/bookings.js';
import { getPreferences } from '../state/preferences.js';
import { generateHolidayItinerary } from '../services/geminiService.js';
import { navigate } from '../router.js';

const HOLIDAY_CACHE_KEY = 'flyeasy_holiday_cache';

function getHolidayCache() {
  try {
    const raw = localStorage.getItem(HOLIDAY_CACHE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch { return {}; }
}

function saveHolidayCache(cache) {
  try {
    localStorage.setItem(HOLIDAY_CACHE_KEY, JSON.stringify(cache));
  } catch { /* ignore */ }
}

function getCachedItinerary(bookingId) {
  const cache = getHolidayCache();
  return cache[bookingId] || null;
}

function setCachedItinerary(bookingId, data, isFallback) {
  const cache = getHolidayCache();
  cache[bookingId] = { data, isFallback };
  saveHolidayCache(cache);
}

export function renderHolidayPage(container, { searchParams }) {
  const queryBookingId = searchParams.get('bookingId');
  const allBookings = getBookings();
  const selectedBooking = queryBookingId 
    ? getBookingById(queryBookingId) 
    : (allBookings.length > 0 ? allBookings[0] : null);

  const userPrefs = getPreferences();

  // Check if we have a cached itinerary for the selected booking
  const initialBookingId = selectedBooking ? selectedBooking.id : 'custom';
  const cachedResult = getCachedItinerary(initialBookingId);

  let state = {
    step: cachedResult ? 'RESULT' : 'INPUT',
    activeBookingId: initialBookingId,
    customDestination: 'Goa',
    customOrigin: 'Delhi',
    customDate: new Date(Date.now() + 86400000 * 7).toISOString().split('T')[0],
    customDuration: '4 Days / 3 Nights',
    itineraryData: cachedResult ? cachedResult.data : null,
    isFallback: cachedResult ? cachedResult.isFallback : false,
    errorMessage: '',
  };

  function getActiveTripDetails() {
    if (state.activeBookingId !== 'custom') {
      const b = getBookingById(state.activeBookingId);
      if (b) return b;
    }
    return {
      toCity: state.customDestination,
      fromCity: state.customOrigin,
      date: state.customDate,
      airline: 'FlyEasy Airlines',
      flightNumber: 'FE-Holiday',
      departureTime: '10:00 AM',
      arrivalTime: '12:30 PM',
    };
  }

  function render() {
    if (state.step === 'LOADING') {
      renderLoading();
    } else if (state.step === 'RESULT' && state.itineraryData) {
      renderResult();
    } else {
      renderInput();
    }
  }

  function renderInput() {
    const activeTrip = getActiveTripDetails();
    const tripStyles = (userPrefs?.tripTypes || []).map((t) => t.charAt(0).toUpperCase() + t.slice(1)).join(', ') || 'Scenic & Adventure';

    container.innerHTML = `
      <div class="holiday-page animate-fade-in">
        <!-- Hero Banner -->
        <div class="holiday-hero glass-panel">
          <div class="holiday-hero-inner">
            <div class="hero-badge">
              ${svgIcon('map', { size: 16 })}
              <span>Smart Itinerary Planner</span>
            </div>
            <h1 class="holiday-title">Make Me a <span class="gradient-text">Holiday</span></h1>
            <p class="holiday-subtitle">
              Turn your flight reservation into a complete, tailored vacation. 
              Our AI connects your booked flights and stored personal preferences into an unforgettable day-by-day journey.
            </p>
          </div>
        </div>

        <div class="holiday-container">
          <!-- Selection Card -->
          <div class="holiday-setup-card glass-panel">
            <div class="setup-header">
              <span class="setup-step-tag">Step 1</span>
              <h2>Select Flight or Trip Destination</h2>
              <p>Link your holiday planner to an existing reservation or enter a custom trip:</p>
            </div>

            <!-- Booking Selector Tabs/Cards -->
            <div class="booking-picker-grid">
              ${allBookings.length === 0 ? `
                <div class="holiday-empty-booking-notice">
                  <div class="empty-notice-icon">${svgIcon('plane', { size: 32 })}</div>
                  <h3>No Flights Booked Yet</h3>
                  <p>Book a flight first, then come back here to generate a personalised itinerary for your destination!</p>
                  <button type="button" class="btn btn-primary mt-3" id="holiday-go-book-btn">
                    ${svgIcon('plane', { size: 15 })} Book a Flight Now
                  </button>
                </div>
              ` : allBookings.map((b) => {
                const hasCache = !!getCachedItinerary(b.id);
                return `
                <div 
                  class="booking-choice-card ${state.activeBookingId === b.id ? 'active' : ''}" 
                  data-booking-id="${b.id}"
                >
                  <div class="choice-top">
                    <span class="choice-airline">${b.airline}</span>
                    <span class="choice-id">${b.id}</span>
                  </div>
                  <div class="choice-route">
                    <strong>${b.fromCity}</strong> ➔ <strong>${b.toCity}</strong>
                  </div>
                  <div class="choice-meta">
                    <span>${svgIcon('calendar', { size: 12 })} ${b.date || 'Upcoming'}</span>
                    <span>${svgIcon('armchair', { size: 12 })} Seat ${b.seatNumber || 'Assigned'}</span>
                    ${hasCache ? `<span class="choice-cached-badge">${svgIcon('checkCircle2', { size: 11 })} Itinerary Ready</span>` : ''}
                  </div>
                </div>
              `}).join('')}

              <div 
                class="booking-choice-card custom-card ${state.activeBookingId === 'custom' ? 'active' : ''}" 
                data-booking-id="custom"
              >
                <div class="choice-top">
                  <span class="choice-airline">Custom Destination</span>
                  <span class="choice-id">Any City</span>
                </div>
                <div class="choice-route">
                  <strong>Plan for Any Place</strong>
                </div>
                <div class="choice-meta">
                  <span>Enter your own destination</span>
                </div>
              </div>
            </div>

            <!-- Custom Destination Inputs if 'custom' selected -->
            ${state.activeBookingId === 'custom' ? `
              <div class="custom-trip-fields animate-fade-in mt-3">
                <div class="form-grid">
                  <div class="form-group">
                    <label for="custom-from">Departure City</label>
                    <input type="text" id="custom-from" class="form-control" value="${state.customOrigin}" />
                  </div>
                  <div class="form-group">
                    <label for="custom-dest">Destination City / Holiday Spot</label>
                    <input type="text" id="custom-dest" class="form-control" value="${state.customDestination}" />
                  </div>
                  <div class="form-group">
                    <label for="custom-date">Travel Date</label>
                    <input type="date" id="custom-date" class="form-control" value="${state.customDate}" min="${new Date().toISOString().split('T')[0]}" />
                  </div>
                </div>
              </div>
            ` : ''}

            <!-- User Preferences Linked Section -->
            <div class="pref-link-box glass-panel mt-4">
              <div class="pref-link-header">
                <div class="pref-badge">
                  ${svgIcon('settings', { size: 14 })}
                </div>
                <div>
                  <h4>Linked Personal Preferences</h4>
                  <p>AI will optimize this holiday based on your travel personality:</p>
                </div>
              </div>
              <div class="pref-tags-row">
                <span class="pref-pill-tag">${svgIcon('star', { size: 12 })} Styles: ${tripStyles}</span>
                <span class="pref-pill-tag">${svgIcon('plane', { size: 12 })} Flight Priority: ${(userPrefs?.flightPreferences || ['Lowest price']).join(', ')}</span>
              </div>
            </div>

            <!-- Generate CTA -->
            <div class="holiday-submit-row mt-4">
              <button type="button" class="btn btn-primary btn-lg btn-holiday-submit" id="generate-holiday-btn">
                ${svgIcon('sparkles', { size: 18 })} Generate Holiday Itinerary for ${activeTrip.toCity || 'Trip'}
              </button>
            </div>
          </div>
        </div>
      </div>
    `;

    // Empty state Go Book handler
    const goBookBtn = container.querySelector('#holiday-go-book-btn');
    if (goBookBtn) goBookBtn.onclick = () => navigate('/book');

    // Event handlers
    container.querySelectorAll('[data-booking-id]').forEach((card) => {
      card.onclick = () => {
        state.activeBookingId = card.getAttribute('data-booking-id');
        // If cached itinerary exists for selected booking, show it directly
        const cached = getCachedItinerary(state.activeBookingId);
        if (cached && state.activeBookingId !== 'custom') {
          state.itineraryData = cached.data;
          state.isFallback = cached.isFallback;
          state.step = 'RESULT';
        } else {
          state.step = 'INPUT';
          state.itineraryData = null;
        }
        render();
      };
    });

    const destInput = container.querySelector('#custom-dest');
    if (destInput) {
      destInput.oninput = (e) => { state.customDestination = e.target.value; };
    }
    const fromInput = container.querySelector('#custom-from');
    if (fromInput) {
      fromInput.oninput = (e) => { state.customOrigin = e.target.value; };
    }
    const dateInput = container.querySelector('#custom-date');
    if (dateInput) {
      dateInput.onchange = (e) => { state.customDate = e.target.value; };
    }

    const genBtn = container.querySelector('#generate-holiday-btn');
    if (genBtn) {
      genBtn.onclick = async () => {
        state.step = 'LOADING';
        render();
        try {
          const trip = getActiveTripDetails();
          const result = await generateHolidayItinerary(trip, userPrefs);
          state.itineraryData = result.data;
          state.isFallback = result.isFallback;
          state.step = 'RESULT';
          // Cache so returning to this page shows the result directly
          setCachedItinerary(state.activeBookingId, result.data, result.isFallback);
          render();
        } catch {
          state.step = 'INPUT';
          state.errorMessage = 'Failed to generate itinerary. Please try again.';
          render();
        }
      };
    }
  }

  function renderLoading() {
    const trip = getActiveTripDetails();
    container.innerHTML = `
      <div class="holiday-loading-page animate-fade-in">
        <div class="loading-card glass-panel text-center">
          <div class="ai-orb-pulse">
            ${svgIcon('map', { size: 36, className: 'spinning-icon' })}
          </div>
          <h2 class="loading-title">Creating Your Holiday Itinerary...</h2>
          <p class="loading-subtitle">
            Crafting tailored daytime activities, dining trails, and sunset viewpoints for 
            <strong>${trip.toCity || 'your destination'}</strong> matching your travel preferences.
          </p>
          <div class="loading-bar-wrap">
            <div class="loading-bar-progress"></div>
          </div>
        </div>
      </div>
    `;
  }

  function renderResult() {
    const data = state.itineraryData;
    const expenses = data.estimatedExpenses || { stay: 0, food: 0, activities: 0, localTransport: 0, total: 0 };

    container.innerHTML = `
      <div class="holiday-result-page animate-fade-in">
        <!-- Breadcrumb / Back Action -->
        <div class="fd-breadcrumb">
          <div class="fd-breadcrumb-inner" style="max-width: 1100px;">
            <button type="button" class="fd-back-btn" id="holiday-back-btn">
              ${svgIcon('arrowLeft', { size: 16 })} Back to Trips
            </button>
            <div class="fd-breadcrumb-path">
              <span>Make Me a Holiday</span>
              ${svgIcon('chevronRight', { size: 14 })}
              <span class="fd-breadcrumb-active">${data.destination} Itinerary</span>
            </div>
          </div>
        </div>

        <div class="result-content-container">
          <!-- Main Itinerary Hero -->
          <div class="holiday-result-header glass-panel">
            <div class="hero-top-meta">
              <span class="dest-badge">
                ${svgIcon('map', { size: 14 })} YOUR TAILORED HOLIDAY
              </span>
              ${state.isFallback ? `
                <span class="badge-fallback-pill">
                  ${svgIcon('info', { size: 12 })} Smart Curated Itinerary
                </span>
              ` : `
                <span class="badge-ai-pill">
                  ${svgIcon('sparkles', { size: 12 })} Gemini AI Personalized
                </span>
              `}
            </div>

            <h1 class="result-destination-title">
              ${data.tripTitle || `Holiday in ${data.destination}`}
            </h1>
            <p class="holiday-dates-tag">
              ${svgIcon('calendar', { size: 14 })} ${data.dates || 'Upcoming Vacation'}
            </p>

            <div class="holiday-why-box mt-3">
              <strong>${svgIcon('star', { size: 14 })} Why This Itinerary Fits You:</strong>
              <p>${data.whyFitsYou || 'Designed to balance relaxation, scenic highlights, and cultural exploration.'}</p>
            </div>
          </div>

          <!-- Day-by-Day Itinerary -->
          <div class="holiday-days-grid mt-4">
            ${(data.itinerary || []).map((dayItem, idx) => `
              <div class="holiday-day-card glass-panel hover-lift">
                <div class="h-day-header">
                  <span class="h-day-tag">DAY ${idx + 1}</span>
                  <h3 class="h-day-title">${dayItem.title}</h3>
                </div>
                <ul class="h-day-highlights">
                  ${(dayItem.highlights || []).map((h) => `
                    <li>
                      <span class="bullet-dot">•</span>
                      <span>${h}</span>
                    </li>
                  `).join('')}
                </ul>
              </div>
            `).join('')}
          </div>

          <!-- Expenses & Travel Tips Grid -->
          <div class="result-two-col-grid mt-4">
            <!-- Left: Estimated Expenses -->
            <div class="result-card glass-panel">
              <h3 class="card-section-title">
                ${svgIcon('dollarSign', { size: 18 })} Estimated Holiday Expenses
              </h3>
              <div class="cost-breakdown-table">
                <div class="cost-row">
                  <span class="cost-label">${svgIcon('armchair', { size: 14 })} Hotel / Stay</span>
                  <span class="cost-val">₹${(expenses.stay || 0).toLocaleString('en-IN')}</span>
                </div>
                <div class="cost-row">
                  <span class="cost-label">${svgIcon('coffee', { size: 14 })} Food &amp; Dining</span>
                  <span class="cost-val">₹${(expenses.food || 0).toLocaleString('en-IN')}</span>
                </div>
                <div class="cost-row">
                  <span class="cost-label">${svgIcon('compass', { size: 14 })} Activities &amp; Sightseeing</span>
                  <span class="cost-val">₹${(expenses.activities || 0).toLocaleString('en-IN')}</span>
                </div>
                <div class="cost-row">
                  <span class="cost-label">${svgIcon('mapPin', { size: 14 })} Local Transport &amp; Cabs</span>
                  <span class="cost-val">₹${(expenses.localTransport || 0).toLocaleString('en-IN')}</span>
                </div>
                <div class="cost-row total-row">
                  <span class="cost-label"><strong>Estimated Total On-Ground</strong></span>
                  <span class="cost-val total-val">₹${(expenses.total || 0).toLocaleString('en-IN')}</span>
                </div>
              </div>
              <p class="cost-disclaimer mt-2">
                * Note: Clearly separated from confirmed airfare.
              </p>
            </div>

            <!-- Right: Packing & Dining Tips -->
            <div class="result-card glass-panel">
              <h3 class="card-section-title">
                ${svgIcon('luggage', { size: 18 })} Packing &amp; Dining Tips
              </h3>
              <div class="tips-sub-section">
                <h4 class="tips-sub-title">🎒 Smart Packing Tips:</h4>
                <ul class="tips-list">
                  ${(data.packingTips || []).map((tip) => `<li>${tip}</li>`).join('')}
                </ul>
              </div>
              <div class="tips-sub-section mt-3">
                <h4 class="tips-sub-title">🍜 Authentic Dining Highlights:</h4>
                <ul class="tips-list">
                  ${(data.localDining || []).map((dine) => `<li>${dine}</li>`).join('')}
                </ul>
              </div>
            </div>
          </div>

          <!-- Actions -->
          <div class="holiday-actions-row mt-4">
            <button type="button" class="btn btn-primary btn-lg" id="holiday-print-btn">
              ${svgIcon('printer', { size: 16 })} Print / Save Itinerary
            </button>
            <button type="button" class="btn btn-secondary btn-lg" id="holiday-regenerate-btn">
              ${svgIcon('refreshCw', { size: 16 })} Regenerate Itinerary
            </button>
          </div>
        </div>
      </div>
    `;

    // Event handlers
    const backBtn = container.querySelector('#holiday-back-btn');
    if (backBtn) {
      backBtn.onclick = () => {
        state.step = 'INPUT';
        render();
      };
    }

    const printBtn = container.querySelector('#holiday-print-btn');
    if (printBtn) {
      printBtn.onclick = () => {
        window.print();
      };
    }

    const regenBtn = container.querySelector('#holiday-regenerate-btn');
    if (regenBtn) {
      regenBtn.onclick = async () => {
        state.step = 'LOADING';
        render();
        const trip = getActiveTripDetails();
        const result = await generateHolidayItinerary(trip, userPrefs);
        state.itineraryData = result.data;
        state.isFallback = result.isFallback;
        state.step = 'RESULT';
        // Update the cache with the regenerated itinerary
        setCachedItinerary(state.activeBookingId, result.data, result.isFallback);
        render();
      };
    }
  }

  render();
}
