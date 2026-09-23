import './index.css';

import { createHeader } from './components/header.js';
import { createFooter } from './components/footer.js';
import { registerRoute, registerCatchAll, initRouter } from './router.js';

import { renderHomePage } from './pages/home.js';
import { renderBookPage } from './pages/book.js';
import { renderResultsPage } from './pages/results.js';
import { renderFlightDetailsPage } from './pages/flightDetails.js';
import { renderSeatSelectionPage } from './pages/seatSelection.js';
import { renderPassengerDetailsPage } from './pages/passengerDetails.js';
import { renderConfirmationPage } from './pages/confirmation.js';
import { renderBookingsPage } from './pages/bookings.js';
import { renderBookingDetailsPage } from './pages/bookingDetails.js';
import { renderSurprisePage } from './pages/surprise.js';
import { renderHolidayPage } from './pages/holiday.js';
import { renderFirstTripPage } from './pages/firstTrip.js';
import { renderChaosPage } from './pages/chaos.js';
import { renderNotFoundPage } from './pages/notFound.js';

function bootstrapApp() {
  const root = document.getElementById('root');
  if (!root) return;

  root.innerHTML = '';

  const appWrapper = document.createElement('div');
  appWrapper.className = 'app-wrapper';

  const header = createHeader();
  const mainContent = document.createElement('main');
  mainContent.className = 'main-content';
  mainContent.id = 'main-content';
  const footer = createFooter();

  appWrapper.appendChild(header);
  appWrapper.appendChild(mainContent);
  appWrapper.appendChild(footer);

  root.appendChild(appWrapper);

  registerRoute('/', () => renderHomePage(mainContent));
  registerRoute('/book', (context) => renderBookPage(mainContent, context));
  registerRoute('/results', (context) => renderResultsPage(mainContent, context));
  registerRoute('/flights/:id', (context) => renderFlightDetailsPage(mainContent, context));
  registerRoute('/seat-selection/:id', (context) => renderSeatSelectionPage(mainContent, context));
  registerRoute('/passenger-details', (context) => renderPassengerDetailsPage(mainContent, context));
  registerRoute('/confirmation/:id', (context) => renderConfirmationPage(mainContent, context));
  registerRoute('/bookings', () => renderBookingsPage(mainContent));
  registerRoute('/bookings/:id', (context) => renderBookingDetailsPage(mainContent, context));
  registerRoute('/surprise', () => renderSurprisePage(mainContent));
  registerRoute('/holiday', (context) => renderHolidayPage(mainContent, context));
  registerRoute('/first-trip', (context) => renderFirstTripPage(mainContent, context));
  registerRoute('/chaos', (context) => renderChaosPage(mainContent, context));
  registerCatchAll(() => renderNotFoundPage(mainContent));

  initRouter();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootstrapApp);
} else {
  bootstrapApp();
}
