import { svgIcon } from '../icons.js';
import {
  getPreferences,
  savePreferences,
  FLIGHT_PREFERENCE_OPTIONS,
  TRIP_TYPE_OPTIONS
} from '../state/preferences.js';

let modalRoot = null;

export function openPreferencesModal(onSaveCallback) {
  if (modalRoot) {
    modalRoot.remove();
    modalRoot = null;
  }

  const currentPrefs = getPreferences();
  let selectedFlightPrefs = [...(currentPrefs.flightPreferences || [])];
  let selectedTripTypes = [...(currentPrefs.tripTypes || [])];

  const modalOverlay = document.createElement('div');
  modalOverlay.className = 'modal-overlay animate-fade-in';
  modalOverlay.id = 'preferences-modal-overlay';
  modalRoot = modalOverlay;

  function renderModalContent() {
    modalOverlay.innerHTML = `
      <div class="modal-dialog preferences-modal glass-panel animate-scale-up" role="dialog" aria-modal="true">
        <div class="modal-header">
          <div class="modal-title-wrap">
            <div class="modal-icon-badge">
              ${svgIcon('sparkles', { size: 20 })}
            </div>
            <div>
              <h2 class="modal-title">Travel Preferences</h2>
              <p class="modal-subtitle">Tell us your travel style so we can tailor flights, surprise trips, and holidays for you.</p>
            </div>
          </div>
          <button type="button" class="modal-close-btn" id="pref-modal-close-btn" aria-label="Close preferences modal">
            ${svgIcon('x', { size: 20 })}
          </button>
        </div>

        <div class="modal-body custom-scrollbar">
          <div class="pref-section">
            <div class="pref-section-header">
              <span class="pref-section-tag">Step 1</span>
              <h3>What matters most to you when flying?</h3>
              <p>Choose your flight priorities:</p>
            </div>

            <div class="pref-grid">
              ${FLIGHT_PREFERENCE_OPTIONS.map((opt) => {
                const isChecked = selectedFlightPrefs.includes(opt.id);
                return `
                  <button
                    type="button"
                    class="pref-card ${isChecked ? 'selected' : ''}"
                    data-pref-id="${opt.id}"
                  >
                    <div class="pref-card-icon">${opt.icon}</div>
                    <div class="pref-card-info">
                      <span class="pref-card-title">${opt.label}</span>
                      <span class="pref-card-desc">${opt.desc}</span>
                    </div>
                    <div class="pref-card-check">
                      ${isChecked ? svgIcon('checkCircle2', { size: 18 }) : ''}
                    </div>
                  </button>
                `;
              }).join('')}
            </div>
          </div>

          <div class="pref-section">
            <div class="pref-section-header">
              <span class="pref-section-tag">Step 2</span>
              <h3>What kind of trips do you take?</h3>
              <p>Select all that apply:</p>
            </div>

            <div class="trip-types-grid">
              ${TRIP_TYPE_OPTIONS.map((t) => {
                const isSelected = selectedTripTypes.includes(t.id);
                return `
                  <button
                    type="button"
                    class="trip-pill ${isSelected ? 'selected' : ''}"
                    data-trip-id="${t.id}"
                  >
                    <span class="trip-pill-icon">${t.icon}</span>
                    <span class="trip-pill-label">${t.label}</span>
                  </button>
                `;
              }).join('')}
            </div>
          </div>
        </div>

        <div class="modal-footer">
          <div class="pref-summary-text">
            <span><strong>${selectedFlightPrefs.length}</strong> flight priorities</span> •
            <span><strong>${selectedTripTypes.length}</strong> trip styles</span>
          </div>
          <div class="modal-actions">
            <button type="button" class="btn btn-secondary" id="pref-modal-cancel-btn">
              Cancel
            </button>
            <button type="button" class="btn btn-primary" id="pref-modal-save-btn">
              ${svgIcon('checkCircle2', { size: 16 })} Save Preferences
            </button>
          </div>
        </div>
      </div>
    `;

    modalOverlay.querySelector('#pref-modal-close-btn').onclick = closeModal;
    modalOverlay.querySelector('#pref-modal-cancel-btn').onclick = closeModal;

    modalOverlay.querySelectorAll('.pref-card').forEach((btn) => {
      btn.onclick = () => {
        const id = btn.getAttribute('data-pref-id');
        if (selectedFlightPrefs.includes(id)) {
          selectedFlightPrefs = selectedFlightPrefs.filter((x) => x !== id);
        } else {
          selectedFlightPrefs.push(id);
        }
        renderModalContent();
      };
    });

    modalOverlay.querySelectorAll('.trip-pill').forEach((btn) => {
      btn.onclick = () => {
        const id = btn.getAttribute('data-trip-id');
        if (selectedTripTypes.includes(id)) {
          selectedTripTypes = selectedTripTypes.filter((x) => x !== id);
        } else {
          selectedTripTypes.push(id);
        }
        renderModalContent();
      };
    });

    modalOverlay.querySelector('#pref-modal-save-btn').onclick = () => {
      savePreferences({
        flightPreferences: selectedFlightPrefs,
        tripTypes: selectedTripTypes,
      });
      closeModal();
      if (onSaveCallback) onSaveCallback();
    };

    modalOverlay.onclick = (e) => {
      if (e.target === modalOverlay) {
        closeModal();
      }
    };
  }

  function closeModal() {
    if (modalRoot) {
      modalRoot.remove();
      modalRoot = null;
    }
  }

  renderModalContent();
  document.body.appendChild(modalOverlay);
}
