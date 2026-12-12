import { useNavigate } from 'react-router';
import Icon from '../components/icons/Icon.jsx';
import SearchForm from '../components/SearchForm.jsx';
import { useUi } from '../context/UiContext.jsx';
import { buildSearchQuery } from '../utils/queryParams.js';

export function HomePage() {
  const navigate = useNavigate();
  const { openPreferencesModal } = useUi();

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

  return (
    <div className="home-page animate-fade-in">
      <section className="hero-section hero-split">
        <div className="hero-split-inner">
          <div className="hero-content-container">
            <div className="hero-badge animate-slide-down">
              <Icon name="sparkles" className="sparkle-icon" size={14} />
              <span>Personalized Flight Booking</span>
            </div>

            <h1 className="hero-title animate-slide-up">
              FlyEasy <span className="gradient-text">Airlines</span>
            </h1>

            <p className="hero-subtitle animate-slide-up delay-1">
              Book flights across India, get AI-powered holiday itineraries, and resolve travel
              disruptions — all in one place.
            </p>

            <div className="hero-cta-wrap animate-slide-up delay-2">
              <button
                type="button"
                className="btn btn-primary btn-hero-center"
                id="book-flight-center-hero-btn"
                onClick={() => navigate('/book')}
              >
                <Icon name="plane" className="btn-icon-plane" size={18} />
                <span>Book a Flight</span>
              </button>

              <button
                type="button"
                className="btn btn-secondary btn-hero-surprise"
                id="home-hero-surprise-btn"
                onClick={() => navigate('/surprise')}
              >
                <Icon name="gift" size={18} />
                <span>Surprise Me</span>
                <span className="nav-ai-badge">AI</span>
              </button>
            </div>
          </div>

          <div className="hero-visual animate-fade-in delay-2" aria-hidden="true">
            <div className="hero-photo"></div>
            <div className="hero-ticket">
              <div className="hero-ticket-main">
                <div className="hero-ticket-row">
                  <div className="hero-ticket-city">
                    <span className="hero-ticket-code">DEL</span>
                    <span className="hero-ticket-name">New Delhi</span>
                  </div>
                  <div className="hero-ticket-path">
                    <svg viewBox="0 0 120 40" className="hero-ticket-arc">
                      <path d="M4 34 Q60 -6 116 34" />
                    </svg>
                    <Icon name="plane" size={16} className="hero-ticket-plane" />
                  </div>
                  <div className="hero-ticket-city align-end">
                    <span className="hero-ticket-code">BOM</span>
                    <span className="hero-ticket-name">Mumbai</span>
                  </div>
                </div>
                <div className="hero-ticket-meta">
                  <span><small>Boarding</small>06:40</span>
                  <span><small>Gate</small>32B</span>
                  <span><small>Seat</small>14A</span>
                </div>
              </div>
              <div className="hero-ticket-stub">
                <span className="hero-ticket-stub-label">FlyEasy</span>
                <span className="hero-ticket-barcode"></span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="home-search-section">
        <div className="section-container">
          <SearchForm onSearch={handleSearch} />
        </div>
      </section>

      <section className="ai-suite-section">
        <div className="section-container">
          <div className="section-header section-header-split">
            <div className="section-tag">
              <Icon name="sparkles" size={14} /> AI-Powered Features
            </div>
            <h2 className="section-title">More Than Just Booking</h2>
            <p className="section-subtitle">
              FlyEasy comes with four built-in AI tools to help you plan, navigate, and recover from
              any travel situation.
            </p>
          </div>

          <div className="ai-features-grid ai-bento">
            <div
              className="ai-feature-card ai-bento-hero glass-panel hover-lift"
              id="card-surprise-feature"
              onClick={() => navigate('/surprise')}
            >
              <div className="feature-badge-pill">
                <Icon name="sparkles" size={12} /> Gemini AI
              </div>
              <div className="ai-card-icon-wrap purple">
                <Icon name="gift" size={28} />
              </div>
              <h3>Surprise Me</h3>
              <p>
                Can't decide where to go? Answer a few questions about your vibe and budget — Gemini
                will suggest a hidden gem destination with full dates and pricing.
              </p>
              <div className="ai-card-footer">
                <span className="action-link-text">
                  Try Surprise Me <Icon name="arrowRight" size={15} />
                </span>
              </div>
            </div>

            <div
              className="ai-feature-card ai-bento-wide glass-panel hover-lift"
              id="card-holiday-feature"
              onClick={() => navigate('/holiday')}
            >
              <div className="feature-badge-pill">
                <Icon name="sparkles" size={12} /> Gemini AI
              </div>
              <div className="ai-card-icon-wrap blue">
                <Icon name="map" size={28} />
              </div>
              <h3>Make Me a Holiday</h3>
              <p>
                Turn any booked flight into a day-by-day vacation itinerary tailored to your travel
                preferences.
              </p>
              <div className="ai-card-footer">
                <span className="action-link-text">
                  Plan Itinerary <Icon name="arrowRight" size={15} />
                </span>
              </div>
            </div>

            <div
              className="ai-feature-card glass-panel hover-lift"
              id="card-first-trip-feature"
              onClick={() => navigate('/first-trip')}
            >
              <div className="feature-badge-pill">First Flyers</div>
              <div className="ai-card-icon-wrap green">
                <Icon name="helpCircle" size={28} />
              </div>
              <h3>First Trip Assistant</h3>
              <p>
                Flying for the first time? Get a step-by-step airport guide covering check-in,
                security, and boarding — with an AI Q&amp;A for any questions.
              </p>
              <div className="ai-card-footer">
                <span className="action-link-text">
                  Open Assistant <Icon name="arrowRight" size={15} />
                </span>
              </div>
            </div>

            <div
              className="ai-feature-card glass-panel hover-lift"
              id="card-chaos-feature"
              onClick={() => navigate('/chaos')}
            >
              <div className="feature-badge-pill amber">Disruption Help</div>
              <div className="ai-card-icon-wrap amber">
                <Icon name="alertTriangle" size={28} />
              </div>
              <h3>Chaos Mode</h3>
              <p>
                Missed flight? Long delay? Bumped seat? Get practical next steps and know your
                passenger rights under DGCA guidelines.
              </p>
              <div className="ai-card-footer">
                <span className="action-link-text">
                  Get Help <Icon name="arrowRight" size={15} />
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="pref-onboarding-section">
        <div className="section-container">
          <div className="pref-banner glass-panel">
            <div className="pref-banner-left">
              <div className="banner-badge">
                <Icon name="settings" size={14} /> Tailored Results
              </div>
              <h2>Set Your Travel Preferences</h2>
              <p>
                Tell us what matters — lowest price, no layovers, or cabin comfort — and we'll rank
                flights accordingly.
              </p>
            </div>
            <button
              type="button"
              className="btn btn-primary"
              id="home-open-prefs-btn"
              onClick={openPreferencesModal}
            >
              <Icon name="settings" size={16} /> Set Preferences
            </button>
          </div>
        </div>
      </section>

      <section className="features-section">
        <div className="section-container">
          <div className="section-header text-center">
            <h2 className="section-title">Why FlyEasy</h2>
            <p className="section-subtitle">
              Built for smooth booking, not just another flight search
            </p>
          </div>

          <div className="features-grid why-grid">
            <div className="feature-card glass-panel hover-lift">
              <div className="feature-icon-wrap blue">
                <Icon name="zap" size={24} />
              </div>
              <h3>Fast Booking</h3>
              <p>
                Reserve your seat in under a minute with no hidden fees and an instant digital
                boarding pass.
              </p>
            </div>

            <div className="feature-card glass-panel hover-lift">
              <div className="feature-icon-wrap gold">
                <Icon name="shieldCheck" size={24} />
              </div>
              <h3>Easy Cancellation</h3>
              <p>Cancel or modify any booking directly from My Bookings with one click.</p>
            </div>

            <div className="feature-card glass-panel hover-lift">
              <div className="feature-icon-wrap green">
                <Icon name="star" size={24} />
              </div>
              <h3>Personalized Ranking</h3>
              <p>
                Flights are sorted based on your own preferences — price, duration, stops, or
                comfort.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="cta-banner-section">
        <div className="section-container">
          <div className="cta-banner glass-panel">
            <div className="cta-content">
              <h2>Ready to book your next trip?</h2>
              <p>
                Search flights across Delhi, Mumbai, and Bangalore — or let our AI suggest your next
                destination.
              </p>
            </div>
            <div className="cta-banner-btns">
              <button
                type="button"
                className="btn btn-primary btn-lg"
                id="home-cta-banner-btn"
                onClick={() => navigate('/book')}
              >
                <Icon name="plane" size={18} /> Book a Flight
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-lg"
                id="home-cta-surprise-btn"
                onClick={() => navigate('/surprise')}
              >
                <Icon name="gift" size={18} /> Surprise Me
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

export default HomePage;
