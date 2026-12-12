import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router';
import { SignUpPage } from '../src/pages/SignUpPage.jsx';
import { AuthProvider } from '../src/context/AuthContext.jsx';

vi.mock('../src/services/authService.js', async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    signUp: vi.fn(async ({ email, displayName }) => {
      await new Promise((resolve) => setTimeout(resolve, 80));
      if (email === 'existing@flyeasy.local') {
        return { ok: false, error: 'An account already exists with this email.' };
      }
      return {
        ok: true,
        user: {
          uid: 'new-user-123',
          name: displayName || 'Test User',
          email,
          provider: 'password',
          emailVerified: false,
        },
        verificationEmailSent: true,
      };
    }),
  };
});

function renderSignUpPage() {
  return render(
    <MemoryRouter initialEntries={['/signup']}>
      <AuthProvider>
        <Routes>
          <Route path="/signup" element={<SignUpPage />} />
          <Route path="/" element={<h1>FlyEasy Home</h1>} />
        </Routes>
      </AuthProvider>
    </MemoryRouter>
  );
}

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
});

describe('SignUpPage', () => {
  it('renders heading, all fields, helper text, and submit button', () => {
    renderSignUpPage();

    expect(screen.getByRole('heading', { name: 'Create Your Account' })).toBeInTheDocument();
    expect(screen.getByLabelText(/Full Name/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Email Address/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/^Password/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Confirm Password/i)).toBeInTheDocument();
    expect(screen.getByText(/At least 8 characters, including a letter and a number/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Create Account/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Continue with Google/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Sign In/i })).toBeInTheDocument();
  });

  it('validates empty inputs on submit', async () => {
    const user = userEvent.setup();
    renderSignUpPage();

    await user.click(screen.getByRole('button', { name: /Create Account/i }));

    expect(screen.getByText('Full name is required.')).toBeInTheDocument();
    expect(screen.getByText('Email is required.')).toBeInTheDocument();
    expect(screen.getByText('Password is required.')).toBeInTheDocument();
    expect(screen.getByText('Please confirm your password.')).toBeInTheDocument();
  });

  it('validates password mismatch and weak password format', async () => {
    const user = userEvent.setup();
    renderSignUpPage();

    await user.type(screen.getByLabelText(/Full Name/i), 'Jane Traveler');
    await user.type(screen.getByLabelText(/Email Address/i), 'jane@flyeasy.local');
    await user.type(screen.getByLabelText(/^Password/i), 'weak');
    await user.type(screen.getByLabelText(/Confirm Password/i), 'mismatch');

    await user.click(screen.getByRole('button', { name: /Create Account/i }));

    expect(screen.getByText(/Password must be at least 8 characters/i)).toBeInTheDocument();
    expect(screen.getByText('Passwords do not match.')).toBeInTheDocument();
  });

  it('submits successfully and shows the verification notice', async () => {
    const user = userEvent.setup();
    renderSignUpPage();

    await user.type(screen.getByLabelText(/Full Name/i), 'Jane Traveler');
    await user.type(screen.getByLabelText(/Email Address/i), 'jane@flyeasy.local');
    await user.type(screen.getByLabelText(/^Password/i), 'Pass1234!');
    await user.type(screen.getByLabelText(/Confirm Password/i), 'Pass1234!');

    await user.click(screen.getByRole('button', { name: /Create Account/i }));

    expect(await screen.findByText('Account Created!')).toBeInTheDocument();
    expect(screen.getByText(/A verification link has been sent to/i)).toBeInTheDocument();
  });
});
