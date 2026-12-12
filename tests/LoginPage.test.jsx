import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router';

import { LoginPage } from '../src/pages/LoginPage.jsx';
import { AuthProvider } from '../src/context/AuthContext.jsx';
import { AUTH_SESSION_KEY } from '../src/services/authStorage.js';
import { DEMO_LOGIN } from '../src/services/authService.js';

vi.mock('../src/services/authService.js', async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    signIn: vi.fn(async ({ email, password }) => {
      // Simulate real auth network latency
      await new Promise((resolve) => setTimeout(resolve, 80));
      if (
        email?.trim().toLowerCase() === actual.DEMO_LOGIN.email.toLowerCase() &&
        password === actual.DEMO_LOGIN.password
      ) {
        return {
          ok: true,
          user: {
            uid: 'test-user-123',
            name: 'Demo Traveler',
            email: actual.DEMO_LOGIN.email,
            provider: 'password',
          },
        };
      }
      return { ok: false, error: 'Invalid email or password. Please try again.' };
    }),
  };
});

const ASYNC_TIMEOUT = 4000;

function renderLoginPage() {
  return render(
    <MemoryRouter initialEntries={['/login']}>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/" element={<h1>FlyEasy Home</h1>} />
        </Routes>
      </AuthProvider>
    </MemoryRouter>
  );
}

function fillCredentials(user, { email = DEMO_LOGIN.email, password = DEMO_LOGIN.password } = {}) {
  return user.type(screen.getByLabelText('Email Address'), email).then(() =>
    user.type(screen.getByLabelText('Password'), password)
  );
}

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
});

describe('LoginPage', () => {
  it('renders the branding, heading and sign-up section', () => {
    renderLoginPage();

    expect(screen.getByRole('heading', { name: 'Welcome Back' })).toBeInTheDocument();
    expect(screen.getByText('FlyEasy Airlines')).toBeInTheDocument();
    expect(screen.getByLabelText('Remember me')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Forgot Password?' })).toBeInTheDocument();
    expect(screen.getByText(/Don't have an account\?/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Sign Up' })).toBeInTheDocument();
  });

  it('shows required errors when submitting an empty form', async () => {
    const user = userEvent.setup();
    renderLoginPage();

    await user.click(screen.getByRole('button', { name: /Sign In/i }));

    expect(screen.getByText('Email is required.')).toBeInTheDocument();
    expect(screen.getByText('Password is required.')).toBeInTheDocument();
    expect(localStorage.getItem(AUTH_SESSION_KEY)).toBeNull();
  });

  it('validates the email format and the password length', async () => {
    const user = userEvent.setup();
    renderLoginPage();

    await user.type(screen.getByLabelText('Email Address'), 'not-an-email');
    await user.type(screen.getByLabelText('Password'), 'short');
    await user.click(screen.getByRole('button', { name: /Sign In/i }));

    expect(screen.getByText('Please enter a valid email address.')).toBeInTheDocument();
    expect(screen.getByText('Password must be at least 8 characters.')).toBeInTheDocument();

    await user.type(screen.getByLabelText('Email Address'), '.in');
    expect(screen.queryByText('Please enter a valid email address.')).not.toBeInTheDocument();
  });

  it('toggles password visibility with the eye button', async () => {
    const user = userEvent.setup();
    renderLoginPage();

    const passwordInput = screen.getByLabelText('Password');
    expect(passwordInput).toHaveAttribute('type', 'password');

    await user.click(screen.getByRole('button', { name: 'Show password' }));

    expect(passwordInput).toHaveAttribute('type', 'text');
    await user.click(screen.getByRole('button', { name: 'Hide password' }));
    expect(passwordInput).toHaveAttribute('type', 'password');
  });

  it('shows the loading state and disables the button while signing in', async () => {
    const user = userEvent.setup();
    renderLoginPage();
    await fillCredentials(user);

    await user.click(screen.getByRole('button', { name: /Sign In/i }));

    const loadingButton = await screen.findByRole('button', { name: /Logging in/i });
    expect(loadingButton).toBeDisabled();
    expect(screen.getByLabelText('Email Address')).toBeDisabled();
  });

  it('signs in with the demo account, stores the session and redirects home', async () => {
    const user = userEvent.setup();
    renderLoginPage();
    await fillCredentials(user);

    await user.click(screen.getByRole('button', { name: /Sign In/i }));

    expect(await screen.findByText('FlyEasy Home', {}, { timeout: ASYNC_TIMEOUT })).toBeInTheDocument();

    const stored = JSON.parse(localStorage.getItem(AUTH_SESSION_KEY));
    expect(stored.user.email).toBe(DEMO_LOGIN.email);
    expect(stored.rememberMe).toBe(true);
  });

  it('keeps the session in sessionStorage when "Remember me" is off', async () => {
    const user = userEvent.setup();
    renderLoginPage();
    await fillCredentials(user);

    await user.click(screen.getByLabelText('Remember me'));
    await user.click(screen.getByRole('button', { name: /Sign In/i }));

    expect(await screen.findByText('FlyEasy Home', {}, { timeout: ASYNC_TIMEOUT })).toBeInTheDocument();
    expect(localStorage.getItem(AUTH_SESSION_KEY)).toBeNull();
    expect(sessionStorage.getItem(AUTH_SESSION_KEY)).toBeTruthy();
  });

  it('shows a login error for invalid credentials', async () => {
    const user = userEvent.setup();
    renderLoginPage();
    await fillCredentials(user, { password: 'WrongPassword1' });

    await user.click(screen.getByRole('button', { name: /Sign In/i }));

    expect(
      await screen.findByText('Invalid email or password. Please try again.', {}, { timeout: ASYNC_TIMEOUT })
    ).toBeInTheDocument();
    expect(localStorage.getItem(AUTH_SESSION_KEY)).toBeNull();
    expect(screen.getByRole('button', { name: /Sign In/i })).toBeEnabled();
  });
});
