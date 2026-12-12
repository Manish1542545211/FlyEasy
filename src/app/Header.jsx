import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router';
import Icon from '../components/icons/Icon.jsx';
import MobileDrawer from './MobileDrawer.jsx';
import HeaderAccount from './HeaderAccount.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useBookings } from '../context/BookingsContext.jsx';
import { usePreferences } from '../context/PreferencesContext.jsx';
import { useUi } from '../context/UiContext.jsx';

/**
 * Site header. Badges (booking count, preferences dot) come from context, so
 * they update immediately after a booking or a preference save — no CustomEvent
 * listeners are involved.
 */
export function Header() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const { user, signOut } = useAuth();
  const { bookingCount } = useBookings();
  const { hasConfiguredPreferences } = usePreferences();
  const { openPreferencesModal } = useUi();

  // Close the drawer on every route change (including back/forward).
  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname]);

  const navItemClass = ({ isActive }) => `nav-item${isActive ? ' active' : ''}`;
  const endNavItemClass = ({ isActive }) => `nav-item${isActive ? ' active' : ''}`;

  return (
    <header className="site-header">
      <div className="header-container">
        <Link to="/" className="brand-logo" id="header-brand-logo">
          <div className="logo-icon-wrap">
            <Icon name="plane" className="logo-icon" size={20} />
          </div>
          <span className="logo-text">
            FlyEasy<span className="logo-accent">.</span>
          </span>
        </Link>

        <nav className="desktop-nav" aria-label="Main Navigation">
          <NavLink to="/" end className={endNavItemClass} id="nav-link-home">
            Home
          </NavLink>

          <NavLink
            to="/surprise"
            className={navItemClass}
            id="nav-link-surprise"
            title="AI Surprise Trip Questionnaire"
          >
            <Icon name="gift" className="nav-icon-sm" size={15} />
            Surprise Me
            <span className="nav-ai-badge">AI</span>
          </NavLink>

          <NavLink
            to="/holiday"
            className={navItemClass}
            id="nav-link-holiday"
            title="Generate Vacation Itinerary"
          >
            <Icon name="map" className="nav-icon-sm" size={15} />
            Holiday
          </NavLink>

          <NavLink
            to="/first-trip"
            className={navItemClass}
            id="nav-link-first-trip"
            title="First Flight Airport Guide & Assistant"
          >
            <Icon name="helpCircle" className="nav-icon-sm" size={15} />
            First Trip
          </NavLink>

          <NavLink
            to="/chaos"
            className={navItemClass}
            id="nav-link-chaos"
            title="Travel Disruption Resolver"
          >
            <Icon name="alertTriangle" className="nav-icon-sm" size={15} />
            Chaos Mode
          </NavLink>

          <NavLink to="/bookings" className={navItemClass} id="nav-link-bookings">
            <Icon name="bookmark" className="nav-icon-sm" size={15} />
            My Bookings
            {bookingCount > 0 && <span className="badge-count">{bookingCount}</span>}
          </NavLink>
        </nav>

        <div className="header-actions">
          <HeaderAccount />

          <button
            type="button"
            className="btn btn-ghost btn-pref-trigger"
            id="header-pref-btn"
            title="Personalize travel preferences"
            onClick={openPreferencesModal}
          >
            <Icon name="settings" size={16} />
            <span className="pref-btn-label">Preferences</span>
            {hasConfiguredPreferences && (
              <span className="pref-indicator-dot" title="Preferences configured"></span>
            )}
          </button>

          <button
            type="button"
            className="btn btn-primary btn-header-cta"
            id="book-flight-header-btn"
            onClick={() => navigate('/book')}
          >
            <Icon name="plane" className="btn-icon-plane" size={16} />
            <span>Book Flight</span>
          </button>

          <button
            type="button"
            className="mobile-toggle-btn"
            id="header-mobile-toggle-btn"
            aria-label="Toggle navigation menu"
            aria-expanded={mobileMenuOpen}
            aria-controls="header-mobile-drawer"
            onClick={() => setMobileMenuOpen((open) => !open)}
          >
            {mobileMenuOpen ? <Icon name="x" size={22} /> : <Icon name="menu" size={22} />}
          </button>
        </div>
      </div>

      {mobileMenuOpen && (
        <MobileDrawer
          user={user}
          bookingCount={bookingCount}
          onNavigate={() => setMobileMenuOpen(false)}
          onSignOut={() => {
            setMobileMenuOpen(false);
            signOut();
            navigate('/');
          }}
          onOpenPreferences={() => {
            setMobileMenuOpen(false);
            openPreferencesModal();
          }}
        />
      )}
    </header>
  );
}

export default Header;
