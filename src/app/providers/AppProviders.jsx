import { UiProvider } from '../../context/UiContext.jsx';
import { AuthProvider } from '../../context/AuthContext.jsx';
import { BookingsProvider } from '../../context/BookingsContext.jsx';
import { PreferencesProvider } from '../../context/PreferencesContext.jsx';
import { AiStatusProvider } from '../../context/AiStatusContext.jsx';

/**
 * Composition root for global state. Lives above the router so the session,
 * bookings and preferences survive navigation.
 */
export function AppProviders({ children }) {
  return (
    <UiProvider>
      <AuthProvider>
        <PreferencesProvider>
          <BookingsProvider>
            <AiStatusProvider>{children}</AiStatusProvider>
          </BookingsProvider>
        </PreferencesProvider>
      </AuthProvider>
    </UiProvider>
  );
}

export default AppProviders;
