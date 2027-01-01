// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from './App';
import { AuthProvider } from './auth/AuthContext';
import { setAccessToken, setCurrentUserId } from './lib/api';

const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status });

// A visitor who is not logged in: the refresh cookie is refused
beforeEach(() => {
  setAccessToken(null);
  setCurrentUserId(null);
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => json(401, { error: { code: 'X', message: 'X' } })),
  );
});

// The refresh cookie works, and /me answers with this user
function logInAs(role: string, orgName: string | null) {
  const user = {
    id: 'u1',
    email: 'user@demo.fundbridge',
    fullName: 'Aarav Patel',
    role,
    totpEnabled: false,
    org: orgName ? { id: 'o1', kind: 'STARTUP', name: orgName, slug: 'org' } : null,
    permission: null,
  };
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string) =>
      json(200, { data: url.endsWith('/me') ? user : { accessToken: 'a1' } }),
    ),
  );
}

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

describe('logged-in routes', () => {
  it('shows /app in the app layout with the founder nav', async () => {
    logInAs('FOUNDER_OWNER', 'Krishi Grid Labs');
    renderAt('/app');

    expect(await screen.findByRole('heading', { name: 'Hello, Aarav Patel' })).toBeTruthy();
    const header = within(screen.getByRole('banner'));
    expect(header.getByRole('link', { name: 'Find investors' })).toBeTruthy();
    expect(header.getByText('Krishi Grid Labs · Founder')).toBeTruthy();
    expect(header.getByText('KG')).toBeTruthy();
  });

  it('opens and closes the mobile menu', async () => {
    logInAs('FOUNDER_OWNER', 'Krishi Grid Labs');
    renderAt('/app');

    fireEvent.click(await screen.findByRole('button', { name: 'Open menu' }));
    const links = screen.getAllByRole('link', { name: 'Find investors' });
    expect(links).toHaveLength(2); // the desktop one and the menu one

    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.getAllByRole('link', { name: 'Find investors' })).toHaveLength(1);
  });

  it('keeps a section link active on its sub-pages, but not the Dashboard', async () => {
    logInAs('FOUNDER_OWNER', 'Krishi Grid Labs');
    renderAt('/app/messages/some-thread');

    const header = within(await screen.findByRole('banner'));
    expect(header.getByRole('link', { name: 'Messages' }).getAttribute('aria-current')).toBe(
      'page',
    );
    expect(header.getByRole('link', { name: 'Dashboard' }).getAttribute('aria-current')).toBeNull();
  });

  it('shows no live strip while there are no numbers', async () => {
    logInAs('FOUNDER_OWNER', 'Krishi Grid Labs');
    renderAt('/app');

    await screen.findByRole('banner');
    expect(screen.queryByText(/live for you/i)).toBeNull();
  });

  it('gives an investor the investor nav', async () => {
    logInAs('INVESTOR_ANALYST', 'Krishi Grid Labs');
    renderAt('/app');

    const header = within(await screen.findByRole('banner'));
    expect(header.getByRole('link', { name: 'Shortlists' })).toBeTruthy();
    expect(header.queryByRole('link', { name: 'Find investors' })).toBeNull();
    expect(header.getByText('Krishi Grid Labs · Investor')).toBeTruthy();
  });

  it('gives an admin only the dashboard link', async () => {
    logInAs('ADMIN', null);
    renderAt('/app');

    const nav = within(await screen.findByRole('navigation', { name: 'Main' }));
    expect(nav.getAllByRole('link').map((link) => link.textContent)).toEqual(['Dashboard']);
  });

  it('shows an unknown address under the app header, not the public one', async () => {
    logInAs('FOUNDER_OWNER', 'Krishi Grid Labs');
    renderAt('/this-page-does-not-exist');

    expect(await screen.findByRole('heading', { name: 'Page not found' })).toBeTruthy();
    const header = within(screen.getByRole('banner'));
    expect(header.getByRole('link', { name: 'Dashboard' })).toBeTruthy();
    expect(screen.queryByRole('link', { name: 'Log in' })).toBeNull();
    expect(screen.queryByText(/never handles money/i)).toBeNull(); // no public footer
    expect(header.getByRole('link', { name: 'FundBridge' }).getAttribute('href')).toBe('/app');
    expect(screen.getByRole('link', { name: 'Go to the home page' }).getAttribute('href')).toBe(
      '/app',
    );
  });

  it.each(['/login', '/register'])('sends a logged-in user from %s to /app', async (path) => {
    logInAs('FOUNDER_OWNER', 'Krishi Grid Labs');
    renderAt(path);

    expect(await screen.findByRole('heading', { name: 'Hello, Aarav Patel' })).toBeTruthy();
  });
});

describe('every /app page needs a login', () => {
  it('sends a logged-out visitor from an unknown /app address to /login', async () => {
    renderAt('/app/does-not-exist?x=1#top');

    expect(await screen.findByRole('button', { name: 'Log in' })).toBeTruthy();
    expect(screen.queryByRole('heading', { name: 'Page not found' })).toBeNull();
  });

  it('brings the visitor back to that address after logging in', async () => {
    const user = {
      id: 'u1',
      email: 'user@demo.fundbridge',
      fullName: 'Aarav Patel',
      role: 'FOUNDER_OWNER',
      totpEnabled: false,
      org: { id: 'o1', kind: 'STARTUP', name: 'Krishi Grid Labs', slug: 'org' },
      permission: 'OWNER',
    };
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string) => {
        if (url.endsWith('/auth/login')) return json(200, { data: { accessToken: 'a1', user } });
        if (url.endsWith('/me')) return json(200, { data: user });
        return json(401, { error: { code: 'X', message: 'X' } });
      }),
    );
    renderAt('/app/does-not-exist');
    await screen.findByRole('button', { name: 'Log in' });

    fireEvent.change(screen.getByLabelText('Email'), { target: { value: user.email } });
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'Demo@12345' } });
    fireEvent.click(screen.getByRole('button', { name: 'Log in' }));

    // back on the address they asked for, which is an unknown /app page: the app 404
    expect(await screen.findByRole('heading', { name: 'Page not found' })).toBeTruthy();
    expect(
      within(screen.getByRole('banner')).getByRole('link', { name: 'Dashboard' }),
    ).toBeTruthy();
  });

  it('shows the app 404, with the app header, to a logged-in user', async () => {
    logInAs('FOUNDER_OWNER', 'Krishi Grid Labs');
    renderAt('/app/does-not-exist');

    expect(await screen.findByRole('heading', { name: 'Page not found' })).toBeTruthy();
    expect(
      within(screen.getByRole('banner')).getByRole('link', { name: 'Dashboard' }),
    ).toBeTruthy();
    expect(screen.queryByText(/never handles money/i)).toBeNull(); // no public footer
  });
});

describe('app header', () => {
  it('has no notifications button until notifications exist', async () => {
    logInAs('FOUNDER_OWNER', 'Krishi Grid Labs');
    renderAt('/app');

    await screen.findByRole('heading', { name: 'Hello, Aarav Patel' });
    expect(screen.queryByRole('button', { name: /notifications/i })).toBeNull();
  });
});
