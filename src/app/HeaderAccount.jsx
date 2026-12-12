import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import Icon from '../components/icons/Icon.jsx';
import { useAuth } from '../context/AuthContext.jsx';

function initials(name) {
  return String(name || 'FlyEasy')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('');
}

function firstName(name) {
  return String(name || '').trim().split(/\s+/)[0] || 'Account';
}

/**
 * Header account control: a Login link for guests, and a small account menu
 * (name, My Bookings, Sign Out) once a session exists.
 */
export function HeaderAccount() {
  const { user, isAuthenticated, signOut } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!menuOpen) return undefined;

    function handlePointerDown(event) {
      if (menuRef.current && !menuRef.current.contains(event.target)) setMenuOpen(false);
    }
    function handleKeyDown(event) {
      if (event.key === 'Escape') setMenuOpen(false);
    }

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [menuOpen]);

  if (!isAuthenticated) {
    return (
      <Link to="/login" className="btn btn-ghost btn-sm header-login-btn" id="header-login-btn">
        <Icon name="logIn" size={16} />
        <span className="account-label">Login</span>
      </Link>
    );
  }

  function handleSignOut() {
    setMenuOpen(false);
    signOut();
    navigate('/');
  }

  return (
    <div className="header-account" ref={menuRef}>
      <button
        type="button"
        className="btn btn-ghost btn-sm header-account-btn"
        id="header-account-btn"
        title={`Signed in as ${user.email}`}
        aria-haspopup="menu"
        aria-expanded={menuOpen}
        onClick={() => setMenuOpen((open) => !open)}
      >
        <span className="account-avatar" aria-hidden="true">
          {initials(user.name)}
        </span>
        <span className="account-label">{firstName(user.name)}</span>
        <Icon name="chevronDown" size={14} />
      </button>

      {menuOpen && (
        <div className="account-menu animate-scale-up" role="menu" aria-label="Account menu">
          <div className="account-menu-head">
            <strong>{user.name}</strong>
            <span>{user.email}</span>
          </div>
          <Link to="/bookings" className="account-menu-item" role="menuitem" onClick={() => setMenuOpen(false)}>
            <Icon name="bookmark" size={15} /> My Bookings
          </Link>
          <button type="button" className="account-menu-item" role="menuitem" onClick={handleSignOut}>
            <Icon name="logOut" size={15} /> Sign Out
          </button>
        </div>
      )}
    </div>
  );
}

export default HeaderAccount;
