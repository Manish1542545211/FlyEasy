// 404 Not Found Page Module
import { svgIcon } from '../icons.js';
import { navigate } from '../router.js';

export function renderNotFoundPage(container) {
  container.innerHTML = `
    <div class="not-found-page animate-fade-in">
      <div class="not-found-card glass-panel text-center">
        <div class="plane-cloud-visual">
          ${svgIcon('plane', { className: 'lost-plane', size: 48 })}
          <span class="error-code">404</span>
        </div>

        <h1>Flight Off-Track!</h1>
        <p class="not-found-text">
          The flight route or destination page you are looking for has entered an unknown turbulence zone.
        </p>

        <div class="actions-row">
          <button type="button" class="btn btn-primary btn-lg" id="not-found-home-btn">
            ${svgIcon('home', { size: 18 })} Return to Home Page
          </button>
          <button type="button" class="btn btn-secondary btn-lg" id="not-found-book-btn">
            ${svgIcon('compass', { size: 18 })} Search Flights
          </button>
        </div>
      </div>
    </div>
  `;

  const homeBtn = container.querySelector('#not-found-home-btn');
  if (homeBtn) homeBtn.onclick = () => navigate('/');

  const bookBtn = container.querySelector('#not-found-book-btn');
  if (bookBtn) bookBtn.onclick = () => navigate('/book');
}
