import { Navigate, useLocation } from 'react-router';
import { useAuth } from '../context/AuthContext.jsx';

/**
 * Route guard that redirects unauthenticated visitors to /login.
 * The original location is passed via `state.from` so LoginPage
 * can redirect back after a successful sign-in.
 *
 * While Firebase is still checking the persisted session (`initialising`)
 * we render nothing to avoid a flash of the login page.
 */
export function ProtectedRoute({ children }) {
  const { isAuthenticated, initialising } = useAuth();
  const location = useLocation();

  if (initialising) {
    return (
      <div className="container py-5 text-center">
        <div className="glass-panel p-5 max-w-md mx-auto" style={{ padding: '3rem' }}>
          <p style={{ color: 'var(--text-muted)', fontSize: '1rem' }}>Loading…</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    const from = location.pathname + (location.search || '') + (location.hash || '');
    return <Navigate to="/login" state={{ from }} replace />;
  }

  return children;
}

export default ProtectedRoute;
