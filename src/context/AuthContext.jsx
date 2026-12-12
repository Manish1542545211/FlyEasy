import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { auth, isFirebaseConfigured } from '../services/firebase.js';
import { readSession, saveSession, clearSession } from '../services/authStorage.js';
import {
  signIn as requestSignIn,
  signUp as requestSignUp,
  signInWithGoogle as requestGoogleSignIn,
  handleRedirectResult,
  resendVerificationEmail as requestResendVerification,
  reloadCurrentUser as requestReloadCurrentUser,
  resetPassword as requestResetPassword,
  signOut as requestSignOut,
  toSessionUser,
} from '../services/authService.js';

const AuthContext = createContext(null);

/**
 * Global Firebase Authentication Provider.
 *
 * Uses `onAuthStateChanged()` as the single source of truth for the entire app.
 * Firebase automatically manages token refresh, persistence, and user lifecycle.
 */
export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => readSession()?.user || null);
  const [initialising, setInitialising] = useState(true);

  // Subscribe to real Firebase auth state changes and handle redirect logins
  useEffect(() => {
    if (!isFirebaseConfigured() || !auth) {
      setInitialising(false);
      return undefined;
    }

    // Process redirect result if arriving back from signInWithRedirect
    handleRedirectResult()
      .then((res) => {
        if (res?.ok && res?.user) {
          setUser(res.user);
          saveSession({ user: res.user, rememberMe: true, signedInAt: Date.now() });
        }
      })
      .catch((err) => {
        console.warn('Google redirect result error', err);
      });

    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      if (firebaseUser) {
        const existingSession = readSession();
        // Respect the user's Remember Me choice from their active session
        const rememberMe = existingSession?.rememberMe ?? true;
        const fallbackName = existingSession?.user?.name || '';
        const sessionUser = toSessionUser(firebaseUser, fallbackName);
        setUser(sessionUser);
        saveSession({
          user: sessionUser,
          rememberMe,
          signedInAt: existingSession?.signedInAt || Date.now(),
        });
      } else {
        setUser(null);
        clearSession();
      }
      setInitialising(false);
    });

    return unsubscribe;
  }, []);

  // --- Actions exposed via context ---

  const signIn = useCallback(async ({ email, password, rememberMe = true }) => {
    const result = await requestSignIn({ email, password, rememberMe });
    if (result.ok && result.user) {
      setUser(result.user);
      saveSession({ user: result.user, rememberMe, signedInAt: Date.now() });
    }
    return result;
  }, []);

  const signUp = useCallback(async ({ email, password, displayName }) => {
    const result = await requestSignUp({ email, password, displayName });
    if (result.ok && result.user) {
      setUser(result.user);
      saveSession({ user: result.user, rememberMe: true, signedInAt: Date.now() });
    }
    return result;
  }, []);

  const signInWithGoogle = useCallback(async ({ rememberMe = true } = {}) => {
    const result = await requestGoogleSignIn({ rememberMe });
    if (result.ok && result.user) {
      setUser(result.user);
      saveSession({ user: result.user, rememberMe, signedInAt: Date.now() });
    }
    return result;
  }, []);

  const resetPassword = useCallback(async (email) => {
    return requestResetPassword(email);
  }, []);

  const resendVerification = useCallback(async () => {
    return requestResendVerification();
  }, []);

  const reloadUser = useCallback(async () => {
    const updated = await requestReloadCurrentUser();
    if (updated) {
      setUser(updated);
      saveSession({
        user: updated,
        rememberMe: readSession()?.rememberMe ?? true,
        signedInAt: Date.now(),
      });
    }
    return updated;
  }, []);

  const signOut = useCallback(async () => {
    await requestSignOut();
    clearSession();
    setUser(null);
  }, []);

  const value = useMemo(
    () => ({
      user,
      isAuthenticated: Boolean(user),
      isEmailVerified: Boolean(user?.emailVerified),
      initialising,
      isConfigured: isFirebaseConfigured(),
      signIn,
      signUp,
      signInWithGoogle,
      resetPassword,
      resendVerification,
      reloadUser,
      signOut,
    }),
    [
      user,
      initialising,
      signIn,
      signUp,
      signInWithGoogle,
      resetPassword,
      resendVerification,
      reloadUser,
      signOut,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

export default AuthContext;
