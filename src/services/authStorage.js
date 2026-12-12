// Auth session persistence adapter.
//
// STORAGE CONTRACT (must never change):
//   key   : 'flyeasy_auth_session'
//   value : JSON object { user: { name, email, provider }, rememberMe, signedInAt }
//
// "Remember me" stores the session in localStorage; otherwise it lives in
// sessionStorage so it disappears when the tab is closed.

export const AUTH_SESSION_KEY = 'flyeasy_auth_session';

function safeParse(raw) {
  try {
    const parsed = JSON.parse(raw);
    return parsed && parsed.user ? parsed : null;
  } catch (e) {
    console.error('Failed to parse auth session', e);
    return null;
  }
}

/** Reads the active session (localStorage first, then sessionStorage). */
export function readSession() {
  try {
    const raw = localStorage.getItem(AUTH_SESSION_KEY) || sessionStorage.getItem(AUTH_SESSION_KEY);
    return raw ? safeParse(raw) : null;
  } catch (e) {
    console.error('Failed to read auth session', e);
    return null;
  }
}

/** Writes the session to the storage that matches `rememberMe`. Never throws. */
export function saveSession(session) {
  const target = session.rememberMe ? localStorage : sessionStorage;
  const other = session.rememberMe ? sessionStorage : localStorage;
  try {
    other.removeItem(AUTH_SESSION_KEY);
    target.setItem(AUTH_SESSION_KEY, JSON.stringify(session));
    return true;
  } catch (e) {
    console.error('Failed to save auth session', e);
    return false;
  }
}

/** Removes the session from both storages. */
export function clearSession() {
  try {
    localStorage.removeItem(AUTH_SESSION_KEY);
    sessionStorage.removeItem(AUTH_SESSION_KEY);
  } catch (e) {
    console.error('Failed to clear auth session', e);
  }
}
