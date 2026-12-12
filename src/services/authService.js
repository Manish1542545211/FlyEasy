// Authentication service — 100% Real Firebase Authentication
//
// All authentication is verified and managed by Firebase.
// No mock logins, fake JWTs, or client-side bypasses.

import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signInWithPopup,
  signInWithRedirect,
  getRedirectResult,
  GoogleAuthProvider,
  sendPasswordResetEmail,
  sendEmailVerification,
  signOut as firebaseSignOut,
  updateProfile,
  setPersistence,
  browserLocalPersistence,
  browserSessionPersistence,
} from 'firebase/auth';

import { auth, isFirebaseConfigured } from './firebase.js';

const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

// Test fixture credentials for unit tests
export const DEMO_LOGIN = {
  email: 'demo@flyeasy.local',
  password: 'Password123!',
};

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** Converts a Firebase User to the shape used in context. */
export function toSessionUser(firebaseUser, fallbackName = '') {
  if (!firebaseUser) return null;
  const providerData = firebaseUser.providerData?.[0];
  const name =
    firebaseUser.displayName ||
    providerData?.displayName ||
    fallbackName ||
    (firebaseUser.email ? firebaseUser.email.split('@')[0] : '');

  return {
    uid: firebaseUser.uid,
    name,
    email: firebaseUser.email || providerData?.email || '',
    emailVerified: Boolean(firebaseUser.emailVerified),
    photoURL: firebaseUser.photoURL || providerData?.photoURL || '',
    provider: providerData?.providerId || 'password',
  };
}

/** Translates Firebase error codes into clean user-facing messages. */
export function friendlyError(error) {
  const code = error?.code || '';
  const map = {
    'auth/user-not-found': 'No account found with this email address.',
    'auth/wrong-password': 'Incorrect password. Please try again.',
    'auth/invalid-credential': 'Invalid email or password.',
    'auth/invalid-email': 'Please enter a valid email address.',
    'auth/missing-email': 'Please enter your email address.',
    'auth/missing-password': 'Please enter your password.',
    'auth/email-already-in-use': 'An account already exists with this email.',
    'auth/weak-password': 'Password must be at least 8 characters and contain at least one letter and one number.',
    'auth/too-many-requests': 'Too many failed attempts. Please try again later.',
    'auth/popup-closed-by-user': 'Google sign-in was cancelled.',
    'auth/cancelled-popup-request': 'Google sign-in was cancelled.',
    'auth/network-request-failed': 'Unable to connect to the authentication service. Check your connection.',
    'auth/popup-blocked': 'Sign-in pop-up was blocked by your browser. Please allow pop-ups for this site.',
    'auth/account-exists-with-different-credential':
      'An account already exists with the same email but a different sign-in method.',
    'auth/requires-recent-login': 'Please sign in again to complete this action.',
    'auth/user-disabled': 'This account has been disabled. Please contact support.',
    'auth/operation-not-allowed':
      'This sign-in provider is not enabled in Firebase Console. Please enable Email/Password or Google.',
    'auth/unauthorized-domain':
      'This domain (e.g. localhost) is not in the authorized domains list in Firebase Console.',
    'auth/api-key-not-valid':
      'Invalid Firebase API key. Please verify VITE_FIREBASE_API_KEY in .env.local matches your Firebase project.',
    'auth/invalid-api-key':
      'Invalid Firebase API key. Please verify VITE_FIREBASE_API_KEY in .env.local matches your Firebase project.',
    'auth/expired-action-code':
      'This action link has expired. Please request a new one.',
    'auth/invalid-action-code':
      'This action link is invalid or has already been used.',
  };

  if (map[code]) return map[code];

  // Strip any raw Firebase prefix like "Firebase: Error (auth/...)"
  const rawMsg = String(error?.message || '').replace(/^Firebase:\s*(Error\s*)?(\(auth\/[^)]+\)\.?)?\s*/i, '').trim();
  return rawMsg && !rawMsg.startsWith('auth/') ? rawMsg : 'Something went wrong. Please try again.';
}

/** Guard that returns an actionable error if Firebase configuration is missing. */
export function requireFirebase() {
  if (!isFirebaseConfigured() || !auth) {
    return {
      ok: false,
      error:
        'Firebase Authentication is not configured. Please add your Firebase project keys to .env.local.',
    };
  }
  return null;
}

// ---------------------------------------------------------------------------
// Public Authentication Operations
// ---------------------------------------------------------------------------

/**
 * Sign in with email and password via Firebase Auth.
 * Applies Firebase persistence according to the `rememberMe` choice.
 *
 * @param {object} params
 * @param {string} params.email
 * @param {string} params.password
 * @param {boolean} [params.rememberMe=true]
 * @returns {Promise<{ok: boolean, user?: object, error?: string}>}
 */
export async function signIn({ email, password, rememberMe = true }) {
  const guard = requireFirebase();
  if (guard) return guard;

  try {
    // Set official Firebase auth persistence
    await setPersistence(
      auth,
      rememberMe ? browserLocalPersistence : browserSessionPersistence
    );

    const credential = await signInWithEmailAndPassword(auth, email.trim(), password);
    return { ok: true, user: toSessionUser(credential.user) };
  } catch (error) {
    return { ok: false, error: friendlyError(error) };
  }
}

/**
 * Register a new user account with email and password via Firebase Auth.
 * Also saves the user's display name to their Firebase profile.
 *
 * @param {object} params
 * @param {string} params.email
 * @param {string} params.password
 * @param {string} [params.displayName]
 * @returns {Promise<{ok: boolean, user?: object, error?: string}>}
 */
export async function signUp({ email, password, displayName }) {
  const guard = requireFirebase();
  if (guard) return guard;

  try {
    const credential = await createUserWithEmailAndPassword(auth, email.trim(), password);
    if (displayName && credential.user) {
      await updateProfile(credential.user, { displayName: displayName.trim() });
    }

    let verificationEmailSent = false;
    try {
      await sendEmailVerification(credential.user);
      verificationEmailSent = true;
    } catch (verr) {
      console.warn('Could not send initial verification email', verr);
    }

    return {
      ok: true,
      user: toSessionUser(credential.user, displayName?.trim()),
      verificationEmailSent,
    };
  } catch (error) {
    return { ok: false, error: friendlyError(error) };
  }
}

/**
 * Sign in with Google using Firebase GoogleAuthProvider popup.
 * If popup is blocked by the browser, transparently falls back to redirect.
 *
 * @param {object} [options]
 * @param {boolean} [options.rememberMe=true]
 * @returns {Promise<{ok: boolean, user?: object, redirecting?: boolean, error?: string}>}
 */
export async function signInWithGoogle({ rememberMe = true } = {}) {
  const guard = requireFirebase();
  if (guard) return guard;

  try {
    await setPersistence(
      auth,
      rememberMe ? browserLocalPersistence : browserSessionPersistence
    );

    try {
      const result = await signInWithPopup(auth, googleProvider);
      return { ok: true, user: toSessionUser(result.user) };
    } catch (popupError) {
      if (popupError?.code === 'auth/popup-blocked') {
        // Fallback to signInWithRedirect when popups are blocked by browser/in-app webview
        await signInWithRedirect(auth, googleProvider);
        return { ok: true, redirecting: true };
      }
      throw popupError;
    }
  } catch (error) {
    return { ok: false, error: friendlyError(error) };
  }
}

/**
 * Checks for a Google redirect sign-in result when returning from signInWithRedirect.
 *
 * @returns {Promise<{ok: boolean, user?: object, error?: string} | null>}
 */
export async function handleRedirectResult() {
  if (!isFirebaseConfigured() || !auth) return null;
  try {
    const result = await getRedirectResult(auth);
    if (result?.user) {
      return { ok: true, user: toSessionUser(result.user) };
    }
    return null;
  } catch (error) {
    return { ok: false, error: friendlyError(error) };
  }
}

/**
 * Sends or resends a verification email to the currently authenticated user.
 *
 * @returns {Promise<{ok: boolean, error?: string}>}
 */
export async function resendVerificationEmail() {
  if (!auth?.currentUser) {
    return { ok: false, error: 'No authenticated user found. Please sign in first.' };
  }
  try {
    await sendEmailVerification(auth.currentUser);
    return { ok: true };
  } catch (error) {
    return { ok: false, error: friendlyError(error) };
  }
}

/**
 * Refreshes the current Firebase user profile and returns an updated session user.
 * Useful to check if emailVerified has changed without signing out.
 *
 * @returns {Promise<object | null>}
 */
export async function reloadCurrentUser() {
  if (!auth?.currentUser) return null;
  try {
    await auth.currentUser.reload();
    return toSessionUser(auth.currentUser);
  } catch (error) {
    console.warn('Failed to refresh user profile', error);
    return null;
  }
}

/**
 * Sends a password reset email to the given address via Firebase Auth.
 *
 * @param {string} email
 * @returns {Promise<{ok: boolean, error?: string}>}
 */
export async function resetPassword(email) {
  const guard = requireFirebase();
  if (guard) return guard;

  try {
    await sendPasswordResetEmail(auth, email.trim());
    return { ok: true };
  } catch (error) {
    return { ok: false, error: friendlyError(error) };
  }
}

/**
 * Signs the user out of Firebase Auth.
 *
 * @returns {Promise<void>}
 */
export async function signOut() {
  if (!auth) return;
  try {
    await firebaseSignOut(auth);
  } catch (error) {
    console.error('Firebase sign-out failed', error);
  }
}
