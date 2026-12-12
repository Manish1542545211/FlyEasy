import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { RouterProvider } from 'react-router';

import { router } from '../src/router.jsx';
import { AppProviders } from '../src/app/providers/AppProviders.jsx';

async function showRoute(path) {
  render(
    <AppProviders>
      <RouterProvider router={router} />
    </AppProviders>
  );
  await router.navigate(path);
}

let errorSpy;

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
});

afterEach(() => {
  errorSpy.mockRestore();
});

describe('application routes', () => {
  it('renders the login page at /login without console errors', async () => {
    await showRoute('/login');

    expect(await screen.findByRole('heading', { name: 'Welcome Back' })).toBeInTheDocument();

    const unexpected = errorSpy.mock.calls
      .map(([message]) => String(message?.message || message))
      .filter((message) => !message.includes('not wrapped in act'));
    expect(unexpected).toEqual([]);
  });

  it('keeps the booking, protected bookings redirect, and 404 routes working', async () => {
    await showRoute('/book');
    expect(await screen.findByRole('heading', { name: 'Book a Flight' })).toBeInTheDocument();

    await router.navigate('/bookings');
    // Protected route redirects unauthenticated visitors to /login
    expect(await screen.findByRole('heading', { name: 'Welcome Back' })).toBeInTheDocument();

    await router.navigate('/unknown-destination');
    expect(await screen.findByRole('heading', { name: 'Flight Off-Track!' })).toBeInTheDocument();
  });
});
