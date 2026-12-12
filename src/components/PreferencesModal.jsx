import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import Icon from './icons/Icon.jsx';
import {
  FLIGHT_PREFERENCE_OPTIONS,
  TRIP_TYPE_OPTIONS,
} from '../services/preferencesStorage.js';
import { usePreferences } from '../context/PreferencesContext.jsx';

/**
 * Travel preferences modal.
 *
 * Behaviour parity with the original imperative modal:
 *   - opens over an overlay appended to <body> (portal, same z-index rules)
 *   - edits a local draft; Cancel/close discards, Save persists
 *   - closes on overlay click, the close button, or Cancel
 * Accessibility additions: Escape closes, focus moves into the dialog and is
 * restored afterwards.
 */
export function PreferencesModal({ open, onClose }) {
  const { preferences, savePreferences } = usePreferences();
  const [selectedFlightPrefs, setSelectedFlightPrefs] = useState(
    () => preferences.flightPreferences || []
  );
  const [selectedTripTypes, setSelectedTripTypes] = useState(() => preferences.tripTypes || []);
  const dialogRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;

    setSelectedFlightPrefs(preferences.flightPreferences || []);
    setSelectedTripTypes(preferences.tripTypes || []);

    const previouslyFocused = document.activeElement;
    if (dialogRef.current) {
      const firstButton = dialogRef.current.querySelector('button');
      if (firstButton) firstButton.focus();
    }

    function onKeyDown(event) {
      if (event.key === 'Escape') onClose();
    }

    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      if (previouslyFocused && typeof previouslyFocused.focus === 'function') {
        previouslyFocused.focus();
      }
    };
    // The draft is intentionally re-synced only when the modal opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  if (!open) return null;

  function toggleFlightPref(id) {
    setSelectedFlightPrefs((current) =>
      current.includes(id) ? current.filter((item) => item !== id) : [...current, id]
    );
  }

  function toggleTripType(id) {
    setSelectedTripTypes((current) =>
      current.includes(id) ? current.filter((item) => item !== id) : [...current, id]
    );
  }

  function handleSave() {
    savePreferences({ flightPreferences: selectedFlightPrefs, tripTypes: selectedTripTypes });
    onClose();
  }

  return createPortal(
    <div
      className="modal-overlay animate-fade-in"
      id="preferences-modal-overlay"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        className="modal-dialog preferences-modal glass-panel animate-scale-up"
        role="dialog"
        aria-modal="true"
        aria-label="Travel Preferences"
        ref={dialogRef}
      >
        <div className="modal-header">
          <div className="modal-title-wrap">
            <div className="modal-icon-badge">
              <Icon name="sparkles" size={20} />
            </div>
            <div>
              <h2 className="modal-title">Travel Preferences</h2>
              <p className="modal-subtitle">
                Tell us your travel style so we can tailor flights, surprise trips, and holidays for
                you.
              </p>
            </div>
          </div>
          <button
            type="button"
            className="modal-close-btn"
            id="pref-modal-close-btn"
            aria-label="Close preferences modal"
            onClick={onClose}
          >
            <Icon name="x" size={20} />
          </button>
        </div>

        <div className="modal-body custom-scrollbar">
          <div className="pref-section">
            <div className="pref-section-header">
              <span className="pref-section-tag">Step 1</span>
              <h3>What matters most to you when flying?</h3>
              <p>Choose your flight priorities:</p>
            </div>

            <div className="pref-grid">
              {FLIGHT_PREFERENCE_OPTIONS.map((option) => {
                const isChecked = selectedFlightPrefs.includes(option.id);
                return (
                  <button
                    key={option.id}
                    type="button"
                    className={`pref-card${isChecked ? ' selected' : ''}`}
                    data-pref-id={option.id}
                    aria-pressed={isChecked}
                    onClick={() => toggleFlightPref(option.id)}
                  >
                    <div className="pref-card-icon">{option.icon}</div>
                    <div className="pref-card-info">
                      <span className="pref-card-title">{option.label}</span>
                      <span className="pref-card-desc">{option.desc}</span>
                    </div>
                    <div className="pref-card-check">
                      {isChecked && <Icon name="checkCircle2" size={18} />}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="pref-section">
            <div className="pref-section-header">
              <span className="pref-section-tag">Step 2</span>
              <h3>What kind of trips do you take?</h3>
              <p>Select all that apply:</p>
            </div>

            <div className="trip-types-grid">
              {TRIP_TYPE_OPTIONS.map((trip) => {
                const isSelected = selectedTripTypes.includes(trip.id);
                return (
                  <button
                    key={trip.id}
                    type="button"
                    className={`trip-pill${isSelected ? ' selected' : ''}`}
                    data-trip-id={trip.id}
                    aria-pressed={isSelected}
                    onClick={() => toggleTripType(trip.id)}
                  >
                    <span className="trip-pill-icon">{trip.icon}</span>
                    <span className="trip-pill-label">{trip.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="modal-footer">
          <div className="pref-summary-text">
            <span>
              <strong>{selectedFlightPrefs.length}</strong> flight priorities
            </span>{' '}
            •{' '}
            <span>
              <strong>{selectedTripTypes.length}</strong> trip styles
            </span>
          </div>
          <div className="modal-actions">
            <button
              type="button"
              className="btn btn-secondary"
              id="pref-modal-cancel-btn"
              onClick={onClose}
            >
              Cancel
            </button>
            <button
              type="button"
              className="btn btn-primary"
              id="pref-modal-save-btn"
              onClick={handleSave}
            >
              <Icon name="checkCircle2" size={16} /> Save Preferences
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}

export default PreferencesModal;

