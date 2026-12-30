// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from './App';
import { AuthProvider } from './auth/AuthContext';
import { setAccessToken } from './lib/api';

// A visitor who is not logged in: the refresh cookie is refused
beforeEach(() => {
  setAccessToken(null);
  vi.stubGlobal(
    'fetch',
    vi.fn(
      async () =>
        new Response(JSON.stringify({ error: { code: 'X', message: 'X' } }), { status: 401 }),
    ),
  );
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

function renderAt(path: string) {
  return render(
    <QueryClientProvider client={new QueryClient()}>
      <AuthProvider>
        <MemoryRouter initialEntries={[path]}>
          <App />
        </MemoryRouter>
      </AuthProvider>
    </QueryClientProvider>,
  );
}

describe('public routes', () => {
  it('shows the not-found page for an unknown address, with the public header and footer', async () => {
    renderAt('/this-page-does-not-exist');

    expect(await screen.findByRole('heading', { name: 'Page not found' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Go to the home page' }).getAttribute('href')).toBe(
      '/',
    );
    const header = within(screen.getByRole('banner'));
    expect(header.getByRole('link', { name: 'Log in' })).toBeTruthy();
    expect(screen.getByText(/never handles money/i)).toBeTruthy(); // footer disclaimer
  });

  it('shows the About page', async () => {
    renderAt('/about');

    expect(await screen.findByRole('heading', { name: 'About FundBridge' })).toBeTruthy();
    expect(screen.queryByText('Page not found')).toBeNull();
  });

  it('does not swallow the pages that already exist', async () => {
    renderAt('/terms');

    expect(await screen.findByRole('heading', { name: 'Terms of use' })).toBeTruthy();
    expect(screen.queryByText('Page not found')).toBeNull();
  });
});
