import { svgIcon } from '../icons.js';
import { navigate } from '../router.js';
import { openPreferencesModal } from '../components/preferencesModal.js';

export function renderHomePage(container) {
  container.innerHTML = `
    <div class="home-page animate-fade-in">
      <section class="hero-section">
        <div class="hero-overlay"></div>
        <div class="hero-content-container">
          <div class="hero-badge animate-slide-down">
            ${svgIcon('sparkles', { className: 'sparkle-icon', size: 14 })}
            <span>Personalized Flight Booking</span>
          </div>

          <h1 class="hero-title animate-slide-up">
            FlyEasy <span class="gradient-text">Airlines</span>
          </h1>

          <p class="hero-subtitle animate-slide-up delay-1">
            Book flights across India, get AI-powered holiday itineraries, and resolve travel disruptions — all in one place.
          </p>

          <div class="hero-cta-wrap animate-slide-up delay-2">
            <button
              type="button"
              class="btn btn-primary btn-hero-center"
              id="book-flight-center-hero-btn"
            >
              ${svgIcon('plane', { className: 'btn-icon-plane', size: 18 })}
              <span>Book a Flight</span>
            </button>

            <button
              type="button"
              class="btn btn-secondary btn-hero-surprise"
              id="home-hero-surprise-btn"
            >
              ${svgIcon('gift', { size: 18 })}
              <span>Surprise Me</span>
              <span class="nav-ai-badge">AI</span>
            </button>
          </div>
        </div>
      </section>

      <section class="ai-suite-section">
        <div class="section-container">
          <div class="section-header text-center">
            <div class="section-tag">${svgIcon('sparkles', { size: 14 })} AI-Powered Features</div>
            <h2 class="section-title">More Than Just Booking</h2>
            <p class="section-subtitle">
              FlyEasy comes with four built-in AI tools to help you plan, navigate, and recover from any travel situation.
            </p>
          </div>

          <div class="ai-features-grid">
            <div class="ai-feature-card glass-panel hover-lift" id="card-surprise-feature">
              <div class="feature-badge-pill">${svgIcon('sparkles', { size: 12 })} Gemini AI</div>
              <div class="ai-card-icon-wrap purple">
                ${svgIcon('gift', { size: 28 })}
              </div>
              <h3>Surprise Me</h3>
              <p>Can't decide where to go? Answer a few questions about your vibe and budget — Gemini will suggest a hidden gem destination with full dates and pricing.</p>
              <div class="ai-card-footer">
                <span class="action-link-text">Try Surprise Me ${svgIcon('arrowRight', { size: 15 })}</span>
              </div>
            </div>

            <div class="ai-feature-card glass-panel hover-lift" id="card-holiday-feature">
              <div class="feature-badge-pill">${svgIcon('sparkles', { size: 12 })} Gemini AI</div>
              <div class="ai-card-icon-wrap blue">
                ${svgIcon('map', { size: 28 })}
              </div>
              <h3>Make Me a Holiday</h3>
              <p>Turn any booked flight into a day-by-day vacation itinerary tailored to your travel preferences.</p>
              <div class="ai-card-footer">
                <span class="action-link-text">Plan Itinerary ${svgIcon('arrowRight', { size: 15 })}</span>
              </div>
            </div>

            <div class="ai-feature-card glass-panel hover-lift" id="card-first-trip-feature">
              <div class="feature-badge-pill">First Flyers</div>
              <div class="ai-card-icon-wrap green">
                ${svgIcon('helpCircle', { size: 28 })}
              </div>
              <h3>First Trip Assistant</h3>
              <p>Flying for the first time? Get a step-by-step airport guide covering check-in, security, and boarding — with an AI Q&amp;A for any questions.</p>
              <div class="ai-card-footer">
                <span class="action-link-text">Open Assistant ${svgIcon('arrowRight', { size: 15 })}</span>
              </div>
            </div>

            <div class="ai-feature-card glass-panel hover-lift" id="card-chaos-feature">
              <div class="feature-badge-pill amber">Disruption Help</div>
              <div class="ai-card-icon-wrap amber">
                ${svgIcon('alertTriangle', { size: 28 })}
              </div>
              <h3>Chaos Mode</h3>
              <p>Missed flight? Long delay? Bumped seat? Get practical next steps and know your passenger rights under DGCA guidelines.</p>
              <div class="ai-card-footer">
                <span class="action-link-text">Get Help ${svgIcon('arrowRight', { size: 15 })}</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section class="pref-onboarding-section">
        <div class="section-container">
          <div class="pref-banner glass-panel">
            <div class="pref-banner-left">
              <div class="banner-badge">${svgIcon('settings', { size: 14 })} Tailored Results</div>
              <h2>Set Your Travel Preferences</h2>
              <p>Tell us what matters — lowest price, no layovers, or cabin comfort — and we'll rank flights accordingly.</p>
            </div>
            <button type="button" class="btn btn-primary" id="home-open-prefs-btn">
              ${svgIcon('settings', { size: 16 })} Set Preferences
            </button>
          </div>
        </div>
      </section>

      <section class="features-section">
        <div class="section-container">
          <div class="section-header text-center">
            <h2 class="section-title">Why FlyEasy</h2>
            <p class="section-subtitle">Built for smooth booking, not just another flight search</p>
          </div>

          <div class="features-grid">
            <div class="feature-card glass-panel hover-lift">
              <div class="feature-icon-wrap blue">
                ${svgIcon('zap', { size: 24 })}
              </div>
              <h3>Fast Booking</h3>
              <p>Reserve your seat in under a minute with no hidden fees and an instant digital boarding pass.</p>
            </div>

            <div class="feature-card glass-panel hover-lift">
              <div class="feature-icon-wrap gold">
                ${svgIcon('shieldCheck', { size: 24 })}
              </div>
              <h3>Easy Cancellation</h3>
              <p>Cancel or modify any booking directly from My Bookings with one click.</p>
            </div>

            <div class="feature-card glass-panel hover-lift">
              <div class="feature-icon-wrap green">
                ${svgIcon('star', { size: 24 })}
              </div>
              <h3>Personalized Ranking</h3>
              <p>Flights are sorted based on your own preferences — price, duration, stops, or comfort.</p>
            </div>
          </div>
        </div>
      </section>

      <section class="cta-banner-section">
        <div class="section-container">
          <div class="cta-banner glass-panel">
            <div class="cta-content">
              <h2>Ready to book your next trip?</h2>
              <p>Search flights across Delhi, Mumbai, and Bangalore — or let our AI suggest your next destination.</p>
            </div>
            <div class="cta-banner-btns">
              <button type="button" class="btn btn-primary btn-lg" id="home-cta-banner-btn">
                ${svgIcon('plane', { size: 18 })} Book a Flight
              </button>
              <button type="button" class="btn btn-secondary btn-lg" id="home-cta-surprise-btn">
                ${svgIcon('gift', { size: 18 })} Surprise Me
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  `;

  container.querySelector('#book-flight-center-hero-btn').onclick = () => navigate('/book');
  container.querySelector('#home-hero-surprise-btn').onclick = () => navigate('/surprise');
  container.querySelector('#home-cta-banner-btn').onclick = () => navigate('/book');
  container.querySelector('#home-cta-surprise-btn').onclick = () => navigate('/surprise');
  container.querySelector('#home-open-prefs-btn').onclick = () => openPreferencesModal();
  container.querySelector('#card-surprise-feature').onclick = () => navigate('/surprise');
  container.querySelector('#card-holiday-feature').onclick = () => navigate('/holiday');
  container.querySelector('#card-first-trip-feature').onclick = () => navigate('/first-trip');
  container.querySelector('#card-chaos-feature').onclick = () => navigate('/chaos');
}
