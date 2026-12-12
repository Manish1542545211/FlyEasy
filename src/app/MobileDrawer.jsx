import { Link, NavLink } from 'react-router';
import Icon from '../components/icons/Icon.jsx';

/**
 * Mobile navigation drawer. Extracted from the header's `mobileMenuOpen` markup.
 * Closes itself on any navigation click (matching the old behaviour) and when
 * the route changes (handled by the header).
 */
export function MobileDrawer({ onNavigate, onOpenPreferences, bookingCount, user, onSignOut }) {
  const itemClass = ({ isActive }) => `mobile-nav-item${isActive ? ' active' : ''}`;
  const endItemClass = ({ isActive }) => `mobile-nav-item${isActive ? ' active' : ''}`;

  return (
    <div className="mobile-drawer animate-slide-down" id="header-mobile-drawer">
      <nav className="mobile-nav">
        <NavLink to="/" end className={endItemClass} onClick={onNavigate}>
          Home
        </NavLink>
        <NavLink to="/surprise" className={itemClass} onClick={onNavigate}>
          <Icon name="gift" size={16} /> Surprise Me (AI)
        </NavLink>
        <NavLink to="/holiday" className={itemClass} onClick={onNavigate}>
          <Icon name="map" size={16} /> Make Me a Holiday
        </NavLink>
        <NavLink to="/first-trip" className={itemClass} onClick={onNavigate}>
          <Icon name="helpCircle" size={16} /> First Trip Assistant
        </NavLink>
        <NavLink to="/chaos" className={itemClass} onClick={onNavigate}>
          <Icon name="alertTriangle" size={16} /> Chaos Mode
        </NavLink>
        <NavLink to="/bookings" className={itemClass} onClick={onNavigate}>
          <Icon name="bookmark" size={16} /> My Bookings ({bookingCount})
        </NavLink>
        {user ? (
          <p className="mobile-account-line">
            <Icon name="userCheck" size={16} /> Signed in as {user.name || user.email}
          </p>
        ) : (
          <NavLink to="/login" className={itemClass} onClick={onNavigate}>
            <Icon name="logIn" size={16} /> Login
          </NavLink>
        )}
        <button
          type="button"
          className="btn btn-secondary btn-full mb-2"
          id="mobile-pref-btn"
          onClick={onOpenPreferences}
        >
          <Icon name="settings" size={16} /> Travel Preferences
        </button>
        {user && (
          <button
            type="button"
            className="btn btn-secondary btn-full mb-2"
            id="mobile-signout-btn"
            onClick={onSignOut}
          >
            <Icon name="logOut" size={16} /> Sign Out
          </button>
        )}
        <Link
          to="/book"
          className="btn btn-primary btn-full"
          id="mobile-book-cta-btn"
          onClick={onNavigate}
        >
          Book Flight Now <Icon name="arrowRight" size={16} />
        </Link>
      </nav>
    </div>
  );
}

export default MobileDrawer;
