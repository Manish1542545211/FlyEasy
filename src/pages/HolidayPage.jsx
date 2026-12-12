import { useState, useCallback } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import Icon from '../components/icons/Icon.jsx';
import Breadcrumb from '../components/Breadcrumb.jsx';
import { generateHolidayItinerary } from '../services/geminiService.js';
import { useBookings } from '../context/BookingsContext.jsx';
import { usePreferences } from '../context/PreferencesContext.jsx';
import { useHolidayCache } from '../hooks/useHolidayCache.js';

function LoadingView({ destination }) {
  return (
    <div className="holiday-loading-page animate-fade-in">
      <div className="loading-card glass-panel text-center">
        <div className="ai-orb-pulse">
          <Icon name="map" size={36} className="spinning-icon" />
        </div>
        <h2 className="loading-title">Creating Your Holiday Itinerary...</h2>
        <p className="loading-subtitle">
          Crafting tailored daytime activities, dining trails, and sunset viewpoints for{' '}
          <strong>{destination || 'your destination'}</strong> matching your travel preferences.
        </p>
        <div className="loading-bar-wrap">
          <div className="loading-bar-progress"></div>
        </div>
      </div>
    </div>
  );
}

function ResultView({ data, isFallback, onBack, onRegenerate }) {
  const expenses = data.estimatedExpenses || { stay: 0, food: 0, activities: 0, localTransport: 0, total: 0 };

  return (
    <div className="holiday-result-page animate-fade-in">
      <Breadcrumb
        backLabel="Back to Trips"
        backId="holiday-back-btn"
        onBack={onBack}
        steps={['Make Me a Holiday']}
        active={`${data.destination} Itinerary`}
        wide
      />

      <div className="result-content-container">
        <div className="holiday-result-header glass-panel">
          <div className="hero-top-meta">
            <span className="dest-badge"><Icon name="map" size={14} /> YOUR TAILORED HOLIDAY</span>
            {isFallback ? (
              <span className="badge-fallback-pill"><Icon name="info" size={12} /> Smart Curated Itinerary</span>
            ) : (
              <span className="badge-ai-pill"><Icon name="sparkles" size={12} /> Gemini AI Personalized</span>
            )}
          </div>
          <h1 className="result-destination-title">{data.tripTitle || `Holiday in ${data.destination}`}</h1>
          <p className="holiday-dates-tag">
            <Icon name="calendar" size={14} /> {data.dates || 'Upcoming Vacation'}
          </p>
          <div className="holiday-why-box mt-3">
            <strong><Icon name="star" size={14} /> Why This Itinerary Fits You:</strong>
            <p>{data.whyFitsYou || 'Designed to balance relaxation, scenic highlights, and cultural exploration.'}</p>
          </div>
        </div>

        <div className="holiday-days-grid mt-4">
          {(data.itinerary || []).map((dayItem, idx) => (
            <div key={idx} className="holiday-day-card glass-panel hover-lift">
              <div className="h-day-header">
                <span className="h-day-tag">DAY {idx + 1}</span>
                <h3 className="h-day-title">{dayItem.title}</h3>
              </div>
              <ul className="h-day-highlights">
                {(dayItem.highlights || []).map((h, i) => (
                  <li key={i}><span className="bullet-dot">•</span><span>{h}</span></li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="result-two-col-grid mt-4">
          <div className="result-card glass-panel">
            <h3 className="card-section-title"><Icon name="dollarSign" size={18} /> Estimated Holiday Expenses</h3>
            <div className="cost-breakdown-table">
              <div className="cost-row">
                <span className="cost-label"><Icon name="armchair" size={14} /> Hotel / Stay</span>
                <span className="cost-val">₹{(expenses.stay || 0).toLocaleString('en-IN')}</span>
              </div>
              <div className="cost-row">
                <span className="cost-label"><Icon name="coffee" size={14} /> Food &amp; Dining</span>
                <span className="cost-val">₹{(expenses.food || 0).toLocaleString('en-IN')}</span>
              </div>
              <div className="cost-row">
                <span className="cost-label"><Icon name="compass" size={14} /> Activities &amp; Sightseeing</span>
                <span className="cost-val">₹{(expenses.activities || 0).toLocaleString('en-IN')}</span>
              </div>
              <div className="cost-row">
                <span className="cost-label"><Icon name="mapPin" size={14} /> Local Transport &amp; Cabs</span>
                <span className="cost-val">₹{(expenses.localTransport || 0).toLocaleString('en-IN')}</span>
              </div>
              <div className="cost-row total-row">
                <span className="cost-label"><strong>Estimated Total On-Ground</strong></span>
                <span className="cost-val total-val">₹{(expenses.total || 0).toLocaleString('en-IN')}</span>
              </div>
            </div>
            <p className="cost-disclaimer mt-2">* Note: Clearly separated from confirmed airfare.</p>
          </div>

          <div className="result-card glass-panel">
            <h3 className="card-section-title"><Icon name="luggage" size={18} /> Packing &amp; Dining Tips</h3>
            <div className="tips-sub-section">
              <h4 className="tips-sub-title">🎒 Smart Packing Tips:</h4>
              <ul className="tips-list">
                {(data.packingTips || []).map((tip, i) => <li key={i}>{tip}</li>)}
              </ul>
            </div>
            <div className="tips-sub-section mt-3">
              <h4 className="tips-sub-title">🍜 Authentic Dining Highlights:</h4>
              <ul className="tips-list">
                {(data.localDining || []).map((dine, i) => <li key={i}>{dine}</li>)}
              </ul>
            </div>
          </div>
        </div>

        <div className="holiday-actions-row mt-4">
          <button type="button" className="btn btn-primary btn-lg" id="holiday-print-btn" onClick={() => window.print()}>
            <Icon name="printer" size={16} /> Print / Save Itinerary
          </button>
          <button type="button" className="btn btn-secondary btn-lg" id="holiday-regenerate-btn" onClick={onRegenerate}>
            <Icon name="refreshCw" size={16} /> Regenerate Itinerary
          </button>
        </div>
      </div>
    </div>
  );
}

export function HolidayPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { bookings, getBookingById } = useBookings();
  const { preferences } = usePreferences();
  const { getCached, setCached } = useHolidayCache();

  const queryBookingId = searchParams.get('bookingId');
  const initialBookingId = queryBookingId || (bookings.length > 0 ? bookings[0].id : 'custom');
  const initialCached = getCached(initialBookingId);

  const [step, setStep] = useState(initialCached ? 'RESULT' : 'INPUT');
  const [activeBookingId, setActiveBookingId] = useState(initialBookingId);
  const [customDestination, setCustomDestination] = useState('Goa');
  const [customOrigin, setCustomOrigin] = useState('Delhi');
  const [customDate, setCustomDate] = useState(new Date(Date.now() + 86400000 * 7).toISOString().split('T')[0]);
  const [itineraryData, setItineraryData] = useState(initialCached ? initialCached.data : null);
  const [isFallback, setIsFallback] = useState(initialCached ? initialCached.isFallback : false);
  const [errorMessage, setErrorMessage] = useState('');

  const tripStyles = (preferences?.tripTypes || []).map((t) => t.charAt(0).toUpperCase() + t.slice(1)).join(', ') || 'Scenic & Adventure';

  function getActiveTripDetails() {
    if (activeBookingId !== 'custom') {
      const b = getBookingById(activeBookingId);
      if (b) return b;
    }
    return {
      toCity: customDestination,
      fromCity: customOrigin,
      date: customDate,
      airline: 'FlyEasy Airlines',
      flightNumber: 'FE-Holiday',
      departureTime: '10:00 AM',
      arrivalTime: '12:30 PM',
    };
  }

  function handleSelectBooking(bookingId) {
    setActiveBookingId(bookingId);
    const cached = getCached(bookingId);
    if (cached && bookingId !== 'custom') {
      setItineraryData(cached.data);
      setIsFallback(cached.isFallback);
      setStep('RESULT');
    } else {
      setStep('INPUT');
      setItineraryData(null);
    }
  }

  const handleGenerate = useCallback(async () => {
    setStep('LOADING');
    setErrorMessage('');
    try {
      const trip = getActiveTripDetails();
      const result = await generateHolidayItinerary(trip, preferences);
      setItineraryData(result.data);
      setIsFallback(result.isFallback);
      setCached(activeBookingId, result.data, result.isFallback);
      setStep('RESULT');
    } catch {
      setStep('INPUT');
      setErrorMessage('Failed to generate itinerary. Please try again.');
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeBookingId, customDestination, customOrigin, customDate, preferences]);

  async function handleRegenerate() {
    setStep('LOADING');
    const trip = getActiveTripDetails();
    const result = await generateHolidayItinerary(trip, preferences);
    setItineraryData(result.data);
    setIsFallback(result.isFallback);
    setCached(activeBookingId, result.data, result.isFallback);
    setStep('RESULT');
  }

  const activeTrip = getActiveTripDetails();
  const todayStr = new Date().toISOString().split('T')[0];

  if (step === 'LOADING') return <LoadingView destination={activeTrip.toCity} />;
  if (step === 'RESULT' && itineraryData) {
    return (
      <ResultView
        data={itineraryData}
        isFallback={isFallback}
        onBack={() => setStep('INPUT')}
        onRegenerate={handleRegenerate}
      />
    );
  }

  return (
    <div className="holiday-page animate-fade-in">
      <div className="holiday-hero glass-panel">
        <div className="holiday-hero-inner">
          <div className="hero-badge">
            <Icon name="map" size={16} /><span>Smart Itinerary Planner</span>
          </div>
          <h1 className="holiday-title">Make Me a <span className="gradient-text">Holiday</span></h1>
          <p className="holiday-subtitle">
            Turn your flight reservation into a complete, tailored vacation.
            Our AI connects your booked flights and stored personal preferences into an unforgettable day-by-day journey.
          </p>
        </div>
      </div>

      <div className="holiday-container">
        <div className="holiday-setup-card glass-panel">
          <div className="setup-header">
            <span className="setup-step-tag">Step 1</span>
            <h2>Select Flight or Trip Destination</h2>
            <p>Link your holiday planner to an existing reservation or enter a custom trip:</p>
          </div>

          <div className="booking-picker-grid">
            {bookings.length === 0 ? (
              <div className="holiday-empty-booking-notice">
                <div className="empty-notice-icon"><Icon name="plane" size={32} /></div>
                <h3>No Flights Booked Yet</h3>
                <p>Book a flight first, then come back here to generate a personalised itinerary for your destination!</p>
                <button type="button" className="btn btn-primary mt-3" id="holiday-go-book-btn" onClick={() => navigate('/book')}>
                  <Icon name="plane" size={15} /> Book a Flight Now
                </button>
              </div>
            ) : (
              bookings.map((b) => {
                const hasCache = !!getCached(b.id);
                return (
                  <div
                    key={b.id}
                    className={`booking-choice-card${activeBookingId === b.id ? ' active' : ''}`}
                    onClick={() => handleSelectBooking(b.id)}
                  >
                    <div className="choice-top">
                      <span className="choice-airline">{b.airline}</span>
                      <span className="choice-id">{b.id}</span>
                    </div>
                    <div className="choice-route">
                      <strong>{b.fromCity}</strong> ➔ <strong>{b.toCity}</strong>
                    </div>
                    <div className="choice-meta">
                      <span><Icon name="calendar" size={12} /> {b.date || 'Upcoming'}</span>
                      <span><Icon name="armchair" size={12} /> Seat {b.seatNumber || 'Assigned'}</span>
                      {hasCache && (
                        <span className="choice-cached-badge"><Icon name="checkCircle2" size={11} /> Itinerary Ready</span>
                      )}
                    </div>
                  </div>
                );
              })
            )}

            <div
              className={`booking-choice-card custom-card${activeBookingId === 'custom' ? ' active' : ''}`}
              onClick={() => handleSelectBooking('custom')}
            >
              <div className="choice-top">
                <span className="choice-airline">Custom Destination</span>
                <span className="choice-id">Any City</span>
              </div>
              <div className="choice-route"><strong>Plan for Any Place</strong></div>
              <div className="choice-meta"><span>Enter your own destination</span></div>
            </div>
          </div>

          {activeBookingId === 'custom' && (
            <div className="custom-trip-fields animate-fade-in mt-3">
              <div className="form-grid">
                <div className="form-group">
                  <label htmlFor="custom-from">Departure City</label>
                  <input type="text" id="custom-from" className="form-control" value={customOrigin} onChange={(e) => setCustomOrigin(e.target.value)} />
                </div>
                <div className="form-group">
                  <label htmlFor="custom-dest">Destination City / Holiday Spot</label>
                  <input type="text" id="custom-dest" className="form-control" value={customDestination} onChange={(e) => setCustomDestination(e.target.value)} />
                </div>
                <div className="form-group">
                  <label htmlFor="custom-date">Travel Date</label>
                  <input type="date" id="custom-date" className="form-control" value={customDate} min={todayStr} onChange={(e) => setCustomDate(e.target.value)} />
                </div>
              </div>
            </div>
          )}

          <div className="pref-link-box glass-panel mt-4">
            <div className="pref-link-header">
              <div className="pref-badge"><Icon name="settings" size={14} /></div>
              <div>
                <h4>Linked Personal Preferences</h4>
                <p>AI will optimize this holiday based on your travel personality:</p>
              </div>
            </div>
            <div className="pref-tags-row">
              <span className="pref-pill-tag"><Icon name="star" size={12} /> Styles: {tripStyles}</span>
              <span className="pref-pill-tag"><Icon name="plane" size={12} /> Flight Priority: {(preferences?.flightPreferences || ['Lowest price']).join(', ')}</span>
            </div>
          </div>

          {errorMessage && (
            <div className="form-error-banner animate-fade-in mt-3">
              <Icon name="alertCircle" size={18} /> {errorMessage}
            </div>
          )}

          <div className="holiday-submit-row mt-4">
            <button type="button" className="btn btn-primary btn-lg btn-holiday-submit" id="generate-holiday-btn" onClick={handleGenerate}>
              <Icon name="sparkles" size={18} /> Generate Holiday Itinerary for {activeTrip.toCity || 'Trip'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default HolidayPage;
