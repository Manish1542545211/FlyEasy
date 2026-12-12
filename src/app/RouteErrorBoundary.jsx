import { Link, useLocation } from 'react-router';
import Icon from '../components/icons/Icon.jsx';

/**
 * Route-level error boundary (wired via `errorElement`). Mirrors the visual
 * language of the existing not-found card so it needs no new CSS.
 */
export function RouteErrorBoundary() {
  const location = useLocation();

  return (
    <div className="not-found-page animate-fade-in">
      <div className="not-found-card glass-panel text-center">
        <div className="plane-cloud-visual">
          <Icon name="alertTriangle" className="lost-plane" size={48} />
          <span className="error-code">!</span>
        </div>
        <h1>Something went off-course</h1>
        <p className="not-found-text">
          We hit unexpected turbulence while loading <code>{location.pathname}</code>. Please try
          again or head back to a known route.
        </p>
        <div className="actions-row">
          <Link to="/" className="btn btn-primary btn-lg" id="route-error-home-btn">
            <Icon name="home" size={18} /> Return to Home Page
          </Link>
          <Link to="/book" className="btn btn-secondary btn-lg" id="route-error-book-btn">
            <Icon name="compass" size={18} /> Search Flights
          </Link>
        </div>
      </div>
    </div>
  );
}

export default RouteErrorBoundary;
