const STORAGE_KEY = 'flyeasy_user_preferences';

export const FLIGHT_PREFERENCE_OPTIONS = [
  { id: 'lowestPrice', label: 'Lowest price', icon: '💵', desc: 'Prioritize budget & cheap airfares' },
  { id: 'shortestDuration', label: 'Shortest travel time', icon: '⏱', desc: 'Fastest routes to your destination' },
  { id: 'comfort', label: 'Comfort', icon: '🛋', desc: 'More legroom, newer aircraft & amenities' },
  { id: 'baggageAllowance', label: 'Baggage allowance', icon: '🧳', desc: 'Generous cabin & check-in luggage' },
  { id: 'fewerLayovers', label: 'Fewer/no layovers', icon: '✈', desc: 'Prefer direct and non-stop flights' },
  { id: 'convenientTime', label: 'Convenient departure time', icon: '🌅', desc: 'Civilized morning & daytime flights' },
];

export const TRIP_TYPE_OPTIONS = [
  { id: 'beach', label: 'Beach', icon: '🏖', desc: 'Sun, sand, and coastal vibes' },
  { id: 'mountains', label: 'Mountains', icon: '🏔', desc: 'Peaks, snow, and scenic trekking' },
  { id: 'historical', label: 'Historical', icon: '🏛', desc: 'Heritage monuments & deep culture' },
  { id: 'city', label: 'City', icon: '🌆', desc: 'Metropolitan skyline & urban energy' },
  { id: 'nature', label: 'Nature', icon: '🌿', desc: 'Forests, wildlife & greenery' },
  { id: 'adventure', label: 'Adventure', icon: '🎉', desc: 'High adrenaline thrills & sports' },
  { id: 'business', label: 'Business', icon: '💼', desc: 'Fast commute & work efficiency' },
  { id: 'family', label: 'Family', icon: '👪', desc: 'Kid-friendly comfort & relaxation' },
  { id: 'couple', label: 'Couple', icon: '❤', desc: 'Romantic getaways & scenic retreats' },
  { id: 'solo', label: 'Solo', icon: '🎒', desc: 'Backpacking & personal discovery' },
];

const DEFAULT_PREFERENCES = {
  configured: false,
  flightPreferences: ['lowestPrice', 'fewerLayovers'],
  tripTypes: ['mountains', 'adventure'],
  updatedAt: null,
};

export function getPreferences() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (parsed && typeof parsed === 'object') {
        return {
          ...DEFAULT_PREFERENCES,
          ...parsed,
        };
      }
    }
  } catch (e) {
    console.error('Failed to parse preferences from localStorage', e);
  }
  return { ...DEFAULT_PREFERENCES };
}

export function savePreferences(newPreferences) {
  try {
    const dataToSave = {
      ...newPreferences,
      configured: true,
      updatedAt: new Date().toISOString(),
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(dataToSave));
    window.dispatchEvent(new CustomEvent('flyeasy:preferences-changed', { detail: dataToSave }));
    return dataToSave;
  } catch (e) {
    console.error('Failed to save preferences to localStorage', e);
    return newPreferences;
  }
}

export function hasCustomPreferences() {
  const prefs = getPreferences();
  return Boolean(prefs && prefs.configured);
}

export function onPreferencesChanged(callback) {
  window.addEventListener('flyeasy:preferences-changed', (e) => {
    callback(e.detail || getPreferences());
  });
}
