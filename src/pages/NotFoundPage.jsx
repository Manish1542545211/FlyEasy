import { Link } from 'react-router';
import Icon from '../components/icons/Icon.jsx';

export function NotFoundPage() {
  return (
    <div className="not-found-page animate-fade-in">
      <div className="not-found-card glass-panel text-center">
        <div className="plane-cloud-visual">
          <Icon name="plane" className="lost-plane" size={48} />
          <span className="error-code">404</span>
        </div>

        <h1>Flight Off-Track!</h1>
        <p className="not-found-text">
          The flight route or destination page you are looking for has entered an unknown turbulence
          zone.
        </p>

        <div className="actions-row">
          <Link to="/" className="btn btn-primary btn-lg" id="not-found-home-btn">
            <Icon name="home" size={18} /> Return to Home Page
          </Link>
          <Link to="/book" className="btn btn-secondary btn-lg" id="not-found-book-btn">
            <Icon name="compass" size={18} /> Search Flights
          </Link>
        </div>
      </div>
    </div>
  );
}

export default NotFoundPage;
