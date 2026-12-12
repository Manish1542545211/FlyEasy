// Preferences reducer — pure, fully unit-testable.

export const PREFERENCES_ACTIONS = {
  HYDRATE: 'PREFERENCES_HYDRATE',
  SAVE: 'PREFERENCES_SAVE',
  STORAGE_ERROR: 'PREFERENCES_STORAGE_ERROR',
};

export function initPreferencesState(preferences) {
  return { preferences, revision: 0, storageError: null };
}

export function preferencesReducer(state, action) {
  switch (action.type) {
    case PREFERENCES_ACTIONS.HYDRATE:
      return { ...state, preferences: action.preferences, storageError: null };

    case PREFERENCES_ACTIONS.SAVE:
      return {
        ...state,
        // Already normalised (`configured: true` + `updatedAt`) by the caller.
        preferences: action.preferences,
        revision: state.revision + 1,
        storageError: null,
      };

    case PREFERENCES_ACTIONS.STORAGE_ERROR:
      return { ...state, storageError: action.message };

    default:
      return state;
  }
}

/* ------------------------------- selectors ------------------------------- */

export function selectFlightPreferences(state) {
  return state.preferences.flightPreferences || [];
}

export function selectTripTypes(state) {
  return state.preferences.tripTypes || [];
}

export function selectHasConfiguredPreferences(state) {
  return Boolean(state.preferences.configured);
}

export function selectPreferenceLabels(state) {
  return (state.preferences.tripTypes || [])
    .map((type) => type.charAt(0).toUpperCase() + type.slice(1))
    .join(', ');
}
