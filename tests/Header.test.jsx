import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router';

import { Header } from '../src/app/Header.jsx';
import { AuthProvider } from '../src/context/AuthContext.jsx';
import { BookingsProvider } from '../src/context/BookingsContext.jsx';
import { PreferencesProvider } from '../src/context/PreferencesContext.jsx';
import { UiProvider } from '../src/context/UiContext.jsx';
import { AUTH_SESSION_KEY } from '../src/services/authStorage.js';

vi.mock('firebase/auth', async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    onAuthStateChanged: vi.fn(() => () => {}),
    getRedirectResult: vi.fn(async () => null),
  };
});

function storeSession() {
  localStorage.setItem(
    AUTH_SESSION_KEY,
    JSON.stringify({
      user: { name: 'Aarav Sharma', email: 'demo@flyeasy.test', provider: 'password' },
      rememberMe: true,
      signedInAt: new Date().toISOString(),
    })
  );
}

function renderHeader() {
  return render(
    <MemoryRouter initialEntries={['/']}>
      <UiProvider>
        <AuthProvider>
          <PreferencesProvider>
            <BookingsProvider>
              <Routes>
                <Route path="/" element={<Header />} />
                <Route path="/login" element={<p>Login page</p>} />
                <Route path="/bookings" element={<p>Bookings page</p>} />
              </Routes>
            </BookingsProvider>
          </PreferencesProvider>
        </AuthProvider>
      </UiProvider>
    </MemoryRouter>
  );
}

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
});

describe('Header account control', () => {
  it('links guests to the login page', () => {
    renderHeader();

    expect(screen.getByRole('link', { name: /Login/i })).toHaveAttribute('href', '/login');
    expect(screen.queryByRole('button', { name: /Signed in as/i })).not.toBeInTheDocument();
  });

  it('shows the account menu with the user details when a session exists', async () => {
    const user = userEvent.setup();
    storeSession();
    renderHeader();

    const accountButton = screen.getByRole('button', { name: /Aarav/i });
    expect(accountButton).toHaveAttribute('aria-expanded', 'false');

    await user.click(accountButton);

    expect(screen.getByText('demo@flyeasy.test')).toBeInTheDocument();
    expect(screen.getByRole('menuitem', { name: /My Bookings/i })).toHaveAttribute('href', '/bookings');
    expect(screen.getByRole('menuitem', { name: /Sign Out/i })).toBeInTheDocument();
  });

  it('signs the user out and returns to the guest state', async () => {
    const user = userEvent.setup();
    storeSession();
    renderHeader();

    await user.click(screen.getByRole('button', { name: /Aarav/i }));
    await user.click(screen.getByRole('menuitem', { name: /Sign Out/i }));

    expect(localStorage.getItem(AUTH_SESSION_KEY)).toBeNull();
    expect(screen.getByRole('link', { name: /Login/i })).toBeInTheDocument();
  });

  it('offers login in the mobile drawer for guests', async () => {
    const user = userEvent.setup();
    renderHeader();

    await user.click(screen.getByRole('button', { name: /Toggle navigation menu/i }));

    const drawer = within(document.getElementById('header-mobile-drawer'));
    expect(drawer.getByRole('link', { name: /Login/i })).toHaveAttribute('href', '/login');
  });

  it('offers sign out in the mobile drawer when signed in', async () => {
    const user = userEvent.setup();
    storeSession();
    renderHeader();

    await user.click(screen.getByRole('button', { name: /Toggle navigation menu/i }));

    const drawer = within(document.getElementById('header-mobile-drawer'));
    expect(drawer.getByText(/Signed in as Aarav Sharma/)).toBeInTheDocument();

    await user.click(drawer.getByRole('button', { name: /Sign Out/i }));
    expect(localStorage.getItem(AUTH_SESSION_KEY)).toBeNull();
  });
});
