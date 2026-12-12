import { createBrowserRouter } from 'react-router';
import AppLayout from './app/AppLayout.jsx';
import RouteErrorBoundary from './app/RouteErrorBoundary.jsx';
import HomePage from './pages/HomePage.jsx';
import BookPage from './pages/BookPage.jsx';
import ResultsPage from './pages/ResultsPage.jsx';
import FlightDetailsPage from './pages/FlightDetailsPage.jsx';
import SeatSelectionPage from './pages/SeatSelectionPage.jsx';
import PassengerDetailsPage from './pages/PassengerDetailsPage.jsx';
import ConfirmationPage from './pages/ConfirmationPage.jsx';
import ProtectedRoute from './app/ProtectedRoute.jsx';
import BookingsPage from './pages/BookingsPage.jsx';
import BookingDetailsPage from './pages/BookingDetailsPage.jsx';
import LoginPage from './pages/LoginPage.jsx';
import SignUpPage from './pages/SignUpPage.jsx';
import ForgotPasswordPage from './pages/ForgotPasswordPage.jsx';
import SurprisePage from './pages/SurprisePage.jsx';
import HolidayPage from './pages/HolidayPage.jsx';
import FirstTripPage from './pages/FirstTripPage.jsx';
import ChaosPage from './pages/ChaosPage.jsx';
import NotFoundPage from './pages/NotFoundPage.jsx';

/**
 * Canonical route table — 100% migrated React application routes.
 */
export const router = createBrowserRouter([
  {
    path: '/',
    element: <AppLayout />,
    errorElement: <RouteErrorBoundary />,
    children: [
      { index: true, element: <HomePage /> },
      { path: 'book', element: <BookPage /> },
      { path: 'results', element: <ResultsPage /> },
      { path: 'flights/:id', element: <FlightDetailsPage /> },
      { path: 'seat-selection/:id', element: <SeatSelectionPage /> },
      { path: 'passenger-details', element: <PassengerDetailsPage /> },
      { path: 'confirmation/:id', element: <ConfirmationPage /> },
      {
        path: 'bookings',
        element: (
          <ProtectedRoute>
            <BookingsPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'bookings/:id',
        element: (
          <ProtectedRoute>
            <BookingDetailsPage />
          </ProtectedRoute>
        ),
      },
      { path: 'login', element: <LoginPage /> },
      { path: 'signup', element: <SignUpPage /> },
      { path: 'forgot-password', element: <ForgotPasswordPage /> },
      { path: 'surprise', element: <SurprisePage /> },
      { path: 'holiday', element: <HolidayPage /> },
      { path: 'first-trip', element: <FirstTripPage /> },
      { path: 'chaos', element: <ChaosPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]);

export default router;

