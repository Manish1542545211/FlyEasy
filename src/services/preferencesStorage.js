// Preferences persistence adapter.
//
// STORAGE CONTRACT (must never change):
//   key   : 'flyeasy_user_preferences'
//   value : JSON object { configured, flightPreferences[], tripTypes[], updatedAt }

export const PREFERENCES_STORAGE_KEY = 'flyeasy_user_preferences';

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

export const DEFAULT_PREFERENCES = {
  configured: false,
  flightPreferences: ['lowestPrice', 'fewerLayovers'],
  tripTypes: ['mountains', 'adventure'],
  updatedAt: null,
};

/** Pure: parsed storage value merged over the defaults (merge semantics kept). */
export function normalizePreferences(raw) {
  const parsed = typeof raw === 'string' ? safeParse(raw) : raw;
  if (parsed && typeof parsed === 'object') {
    return { ...DEFAULT_PREFERENCES, ...parsed };
  }
  return { ...DEFAULT_PREFERENCES };
}

/** Pure: adds `configured` + a fresh `updatedAt`, exactly like the old save. */
export function normalizePreferencesForSave(newPreferences) {
  return {
    ...newPreferences,
    configured: true,
    updatedAt: new Date().toISOString(),
  };
}

function safeParse(raw) {
  try {
    return JSON.parse(raw);
  } catch (e) {
    console.error('Failed to parse preferences from localStorage', e);
    return null;
  }
}

/** Reads persisted preferences (synchronously). */
export function getPreferences() {
  try {
    return normalizePreferences(localStorage.getItem(PREFERENCES_STORAGE_KEY));
  } catch (e) {
    console.error('Failed to read preferences from localStorage', e);
    return { ...DEFAULT_PREFERENCES };
  }
}

/** Writes preferences; returns the saved object. Never throws. */
export function savePreferences(newPreferences) {
  const dataToSave = normalizePreferencesForSave(newPreferences);
  try {
    localStorage.setItem(PREFERENCES_STORAGE_KEY, JSON.stringify(dataToSave));
  } catch (e) {
    console.error('Failed to save preferences to localStorage', e);
  }
  return dataToSave;
}

export function hasCustomPreferences() {
  return Boolean(getPreferences().configured);
}
