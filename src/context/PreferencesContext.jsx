import { createContext, useCallback, useContext, useEffect, useMemo, useReducer } from 'react';
import {
  PREFERENCES_ACTIONS,
  initPreferencesState,
  preferencesReducer,
  selectFlightPreferences,
  selectHasConfiguredPreferences,
  selectPreferenceLabels,
  selectTripTypes,
} from './preferencesReducer.js';
import {
  PREFERENCES_STORAGE_KEY,
  getPreferences,
  normalizePreferences,
  normalizePreferencesForSave,
  savePreferences as writePreferencesStorage,
} from '../services/preferencesStorage.js';

const PreferencesContext = createContext(null);

export function PreferencesProvider({ children }) {
  const [state, dispatch] = useReducer(preferencesReducer, undefined, () =>
    initPreferencesState(getPreferences())
  );

  // Persist only explicit saves (the defaults are never written on first load).
  useEffect(() => {
    if (state.revision === 0) return;
    writePreferencesStorage({
      flightPreferences: state.preferences.flightPreferences,
      tripTypes: state.preferences.tripTypes,
    });
  }, [state.preferences, state.revision]);

  useEffect(() => {
    function handleStorage(event) {
      if (event.key !== PREFERENCES_STORAGE_KEY) return;
      dispatch({
        type: PREFERENCES_ACTIONS.HYDRATE,
        preferences: normalizePreferences(event.newValue),
      });
    }
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  /** Saves a preference draft, applying `configured` + `updatedAt`. */
  const savePreferences = useCallback((draft) => {
    const normalized = normalizePreferencesForSave({
      flightPreferences: draft.flightPreferences || [],
      tripTypes: draft.tripTypes || [],
    });
    dispatch({ type: PREFERENCES_ACTIONS.SAVE, preferences: normalized });
    return normalized;
  }, []);

  const value = useMemo(
    () => ({
      preferences: state.preferences,
      flightPreferences: selectFlightPreferences(state),
      tripTypes: selectTripTypes(state),
      hasConfiguredPreferences: selectHasConfiguredPreferences(state),
      preferenceLabels: selectPreferenceLabels(state),
      storageError: state.storageError,
      savePreferences,
    }),
    [state, savePreferences]
  );

  return <PreferencesContext.Provider value={value}>{children}</PreferencesContext.Provider>;
}

export function usePreferences() {
  const context = useContext(PreferencesContext);
  if (!context) {
    throw new Error('usePreferences must be used within a PreferencesProvider');
  }
  return context;
}

export default PreferencesContext;
