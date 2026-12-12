// Firebase app initialisation.
//
// Every VITE_FIREBASE_* variable is a *public* project identifier — they are
// safe to bundle into the client and are NOT secret keys. The real security
// boundary is Firebase Security Rules (server-side) and the Auth provider
// configuration in the Firebase console.
//
// See .env.example for the full list of required variables.

import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

/**
 * Returns true when all required Firebase env vars are present.
 * The app can still render (login will show a configuration notice) but
 * Firebase calls will fail gracefully.
 */
export function isFirebaseConfigured() {
  return Boolean(
    firebaseConfig.apiKey &&
    firebaseConfig.authDomain &&
    firebaseConfig.projectId &&
    firebaseConfig.appId
  );
}

let app = null;
let auth = null;

if (isFirebaseConfigured()) {
  app = initializeApp(firebaseConfig);
  auth = getAuth(app);
}

export { app, auth };
