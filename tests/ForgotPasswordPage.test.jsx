import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router';
import { ForgotPasswordPage } from '../src/pages/ForgotPasswordPage.jsx';
import { AuthProvider } from '../src/context/AuthContext.jsx';

vi.mock('../src/services/authService.js', async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    resetPassword: vi.fn(async (email) => {
      await new Promise((resolve) => setTimeout(resolve, 60));
      if (email === 'error@flyeasy.local') {
        return { ok: false, error: 'Unable to send reset email. Please try again.' };
      }
      return { ok: true };
    }),
  };
});

function renderForgotPasswordPage() {
  return render(
    <MemoryRouter initialEntries={['/forgot-password']}>
      <AuthProvider>
        <Routes>
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          <Route path="/login" element={<h1>Login Page</h1>} />
        </Routes>
      </AuthProvider>
    </MemoryRouter>
  );
}

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
});

describe('ForgotPasswordPage', () => {
  it('renders heading, email field, submit button, and back to sign in link', () => {
    renderForgotPasswordPage();

    expect(screen.getByRole('heading', { name: 'Reset Your Password' })).toBeInTheDocument();
    expect(screen.getByLabelText(/Email Address/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Send Reset Link/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Back to Sign In/i })).toBeInTheDocument();
  });

  it('validates empty and invalid email formats', async () => {
    const user = userEvent.setup();
    renderForgotPasswordPage();

    await user.click(screen.getByRole('button', { name: /Send Reset Link/i }));
    expect(screen.getByText('Please enter your email address.')).toBeInTheDocument();

    await user.type(screen.getByLabelText(/Email Address/i), 'invalid-email');
    await user.click(screen.getByRole('button', { name: /Send Reset Link/i }));
    expect(screen.getByText('Please enter a valid email address.')).toBeInTheDocument();
  });

  it('submits successfully and presents privacy-conscious instructions', async () => {
    const user = userEvent.setup();
    renderForgotPasswordPage();

    await user.type(screen.getByLabelText(/Email Address/i), 'traveler@flyeasy.local');
    await user.click(screen.getByRole('button', { name: /Send Reset Link/i }));

    expect(await screen.findByRole('heading', { name: 'Check Your Email' })).toBeInTheDocument();
    expect(
      screen.getByText(/If an account exists for/i)
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Back to Sign In/i })).toBeInTheDocument();
  });
});
