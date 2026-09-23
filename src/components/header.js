import { svgIcon } from '../icons.js';
import { navigate } from '../router.js';
import { getBookings, onBookingsChanged } from '../state/bookings.js';
import { getPreferences, onPreferencesChanged } from '../state/preferences.js';
import { openPreferencesModal } from './preferencesModal.js';

let headerElement = null;
let mobileMenuOpen = false;

export function createHeader() {
  const header = document.createElement('header');
  header.className = 'site-header';
  headerElement = header;

  renderHeader();

  window.addEventListener('flyeasy:route-changed', () => {
    mobileMenuOpen = false;
    renderHeader();
  });

  onBookingsChanged(() => {
    renderHeader();
  });

  onPreferencesChanged(() => {
    renderHeader();
  });

  return header;
}

function renderHeader() {
  if (!headerElement) return;

  const pathname = window.location.pathname || '/';
  const bookings = getBookings();
  const bookingCount = bookings.length;
  const prefs = getPreferences();
  const hasPrefs = prefs && prefs.configured;

  const isHomeActive = pathname === '/';
  const isSurpriseActive = pathname.startsWith('/surprise');
  const isHolidayActive = pathname.startsWith('/holiday');
  const isFirstTripActive = pathname.startsWith('/first-trip');
  const isChaosActive = pathname.startsWith('/chaos');
  const isBookingsActive = pathname.startsWith('/bookings');

  headerElement.innerHTML = `
    <div class="header-container">
      <a href="/" class="brand-logo" id="header-brand-logo">
        <div class="logo-icon-wrap">
          ${svgIcon('plane', { className: 'logo-icon', size: 20 })}
        </div>
        <span class="logo-text">FlyEasy<span class="logo-accent">.</span></span>
      </a>

      <nav class="desktop-nav" aria-label="Main Navigation">
        <a
          href="/"
          class="nav-item ${isHomeActive ? 'active' : ''}"
          id="nav-link-home"
        >
          Home
        </a>

        <a
          href="/surprise"
          class="nav-item ${isSurpriseActive ? 'active' : ''}"
          id="nav-link-surprise"
          title="AI Surprise Trip Questionnaire"
        >
          ${svgIcon('gift', { className: 'nav-icon-sm', size: 15 })}
          Surprise Me
          <span class="nav-ai-badge">AI</span>
        </a>

        <a
          href="/holiday"
          class="nav-item ${isHolidayActive ? 'active' : ''}"
          id="nav-link-holiday"
          title="Generate Vacation Itinerary"
        >
          ${svgIcon('map', { className: 'nav-icon-sm', size: 15 })}
          Holiday
        </a>

        <a
          href="/first-trip"
          class="nav-item ${isFirstTripActive ? 'active' : ''}"
          id="nav-link-first-trip"
          title="First Flight Airport Guide & Assistant"
        >
          ${svgIcon('helpCircle', { className: 'nav-icon-sm', size: 15 })}
          First Trip
        </a>

        <a
          href="/chaos"
          class="nav-item ${isChaosActive ? 'active' : ''}"
          id="nav-link-chaos"
          title="Travel Disruption Resolver"
        >
          ${svgIcon('alertTriangle', { className: 'nav-icon-sm', size: 15 })}
          Chaos Mode
        </a>

        <a
          href="/bookings"
          class="nav-item ${isBookingsActive ? 'active' : ''}"
          id="nav-link-bookings"
        >
          ${svgIcon('bookmark', { className: 'nav-icon-sm', size: 15 })}
          My Bookings
          ${bookingCount > 0 ? `<span class="badge-count">${bookingCount}</span>` : ''}
        </a>
      </nav>

      <div class="header-actions">
        <button
          type="button"
          class="btn btn-ghost btn-pref-trigger"
          id="header-pref-btn"
          title="Personalize travel preferences"
        >
          ${svgIcon('settings', { size: 16 })}
          <span class="pref-btn-label">Preferences</span>
          ${hasPrefs ? `<span class="pref-indicator-dot" title="Preferences configured"></span>` : ''}
        </button>

        <button
          type="button"
          class="btn btn-primary btn-header-cta"
          id="book-flight-header-btn"
        >
          ${svgIcon('plane', { className: 'btn-icon-plane', size: 16 })}
          <span>Book Flight</span>
        </button>

        <button
          type="button"
          class="mobile-toggle-btn"
          id="header-mobile-toggle-btn"
          aria-label="Toggle navigation menu"
        >
          ${mobileMenuOpen ? svgIcon('x', { size: 22 }) : svgIcon('menu', { size: 22 })}
        </button>
      </div>
    </div>

    ${mobileMenuOpen ? `
      <div class="mobile-drawer animate-slide-down" id="header-mobile-drawer">
        <nav class="mobile-nav">
          <a href="/" class="mobile-nav-item ${isHomeActive ? 'active' : ''}" data-action="close-mobile">
            Home
          </a>
          <a href="/surprise" class="mobile-nav-item ${isSurpriseActive ? 'active' : ''}" data-action="close-mobile">
            ${svgIcon('gift', { size: 16 })} Surprise Me (AI)
          </a>
          <a href="/holiday" class="mobile-nav-item ${isHolidayActive ? 'active' : ''}" data-action="close-mobile">
            ${svgIcon('map', { size: 16 })} Make Me a Holiday
          </a>
          <a href="/first-trip" class="mobile-nav-item ${isFirstTripActive ? 'active' : ''}" data-action="close-mobile">
            ${svgIcon('helpCircle', { size: 16 })} First Trip Assistant
          </a>
          <a href="/chaos" class="mobile-nav-item ${isChaosActive ? 'active' : ''}" data-action="close-mobile">
            ${svgIcon('alertTriangle', { size: 16 })} Chaos Mode
          </a>
          <a href="/bookings" class="mobile-nav-item ${isBookingsActive ? 'active' : ''}" data-action="close-mobile">
            ${svgIcon('bookmark', { size: 16 })} My Bookings (${bookingCount})
          </a>
          <button type="button" class="btn btn-secondary btn-full mb-2" id="mobile-pref-btn">
            ${svgIcon('settings', { size: 16 })} Travel Preferences
          </button>
          <button type="button" class="btn btn-primary btn-full" id="mobile-book-cta-btn">
            Book Flight Now ${svgIcon('arrowRight', { size: 16 })}
          </button>
        </nav>
      </div>
    ` : ''}
  `;

  headerElement.querySelector('#header-pref-btn').onclick = () => openPreferencesModal();

  const mobilePrefBtn = headerElement.querySelector('#mobile-pref-btn');
  if (mobilePrefBtn) {
    mobilePrefBtn.onclick = () => {
      mobileMenuOpen = false;
      renderHeader();
      openPreferencesModal();
    };
  }

  headerElement.querySelector('#book-flight-header-btn').onclick = () => {
    mobileMenuOpen = false;
    navigate('/book');
  };

  headerElement.querySelector('#header-mobile-toggle-btn').onclick = () => {
    mobileMenuOpen = !mobileMenuOpen;
    renderHeader();
  };

  const mobileBookBtn = headerElement.querySelector('#mobile-book-cta-btn');
  if (mobileBookBtn) {
    mobileBookBtn.onclick = () => {
      mobileMenuOpen = false;
      navigate('/book');
    };
  }

  headerElement.querySelectorAll('[data-action="close-mobile"]').forEach((link) => {
    link.addEventListener('click', () => {
      mobileMenuOpen = false;
      renderHeader();
    });
  });
}
