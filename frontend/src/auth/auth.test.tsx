// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { apiFetch, setAccessToken, setCurrentUserId } from '../lib/api';
import { reloadPage } from '../lib/reload';
import AppHomePage from '../pages/app/AppHomePage';
import LoginPage from '../pages/auth/LoginPage';
import ResetPasswordPage from '../pages/auth/ResetPasswordPage';
import { AuthProvider, useAuth } from './AuthContext';
import { RedirectIfLoggedIn } from './RedirectIfLoggedIn';
import { RequireAuth } from './RequireAuth';

// jsdom cannot reload a page, so the tests only check that a reload was asked for
vi.mock('../lib/reload', () => ({ reloadPage: vi.fn() }));

// An access token has three parts; the middle one holds the user id ("sub")
const jwtFor = (sub: string) =>
  `header.${btoa(JSON.stringify({ sub })).replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_')}.signature`;

const fetchMock = vi.fn();
const routes = new Map<string, () => Response>();

const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status });
const ok = (data: unknown) => json(200, { data });
const fail = (status: number, code: string) => json(status, { error: { code, message: code } });

const founder = {
  id: 'u1',
  email: 'founder@demo.fundbridge',
  fullName: 'Aarav Patel',
  role: 'FOUNDER_OWNER',
  totpEnabled: false,
  org: null,
  permission: null,
};

// route('POST /auth/login', () => ok(...)) answers that call. Any call nobody described fails the test.
function route(key: string, answer: () => Response) {
  const [method, path] = key.split(' ');
  routes.set(`${method} /api/v1${path}`, answer);
}

const loggedIn = () => {
  route('POST /auth/refresh', () => ok({ accessToken: 'a1' }));
  route('GET /me', () => ok(founder));
};
const loggedOut = () => route('POST /auth/refresh', () => fail(401, 'INVALID_REFRESH_TOKEN'));

beforeEach(() => {
  routes.clear();
  setAccessToken(null);
  setCurrentUserId(null);
  vi.mocked(reloadPage).mockClear();
  fetchMock.mockReset();
  fetchMock.mockImplementation(async (url: string, init?: RequestInit) => {
    const answer = routes.get(`${init?.method ?? 'GET'} ${url}`);
    if (!answer) throw new Error(`unexpected request: ${init?.method ?? 'GET'} ${url}`);
    return answer();
  });
  vi.stubGlobal('fetch', fetchMock);
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

function Where() {
  const { pathname, search, hash } = useLocation();
  return <p data-testid="where">{pathname + search + hash}</p>;
}

// Shows who this tab thinks is logged in
function Who() {
  const { user } = useAuth();
  return <p data-testid="who">{user ? user.email : 'nobody'}</p>;
}

function renderApp(startAt: string) {
  return render(
    <QueryClientProvider client={new QueryClient()}>
      <AuthProvider>
        <MemoryRouter initialEntries={[startAt]}>
          <Where />
          <Who />
          <Routes>
            <Route element={<RedirectIfLoggedIn />}>
              <Route path="/login" element={<LoginPage />} />
            </Route>
            <Route path="/reset-password" element={<ResetPasswordPage />} />
            <Route element={<RequireAuth />}>
              <Route path="/app" element={<AppHomePage />} />
            </Route>
          </Routes>
        </MemoryRouter>
      </AuthProvider>
    </QueryClientProvider>,
  );
}

const where = () => screen.getByTestId('where').textContent;

function logIn() {
  fireEvent.change(screen.getByLabelText('Email'), {
    target: { value: 'founder@demo.fundbridge' },
  });
  fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'Demo@12345' } });
  fireEvent.click(screen.getByRole('button', { name: 'Log in' }));
}

const bodyOf = (key: string) => {
  const [method, path] = key.split(' ');
  const call = fetchMock.mock.calls.find(
    ([url, init]) => url === `/api/v1${path}` && (init?.method ?? 'GET') === method,
  );
  return JSON.parse(call![1].body);
};

describe('session restore', () => {
  it('logs the user in again from the refresh cookie after a page load', async () => {
    loggedIn();
    renderApp('/app');

    expect(screen.getByRole('status').textContent).toContain('Loading');
    expect(await screen.findByText('Hello, Aarav Patel')).toBeTruthy();
    expect(where()).toBe('/app');
  });
});

describe('login', () => {
  it('logs in with email and password and opens /app', async () => {
    loggedOut();
    route('POST /auth/login', () => ok({ accessToken: 'a1', user: founder }));
    route('GET /me', () => ok(founder));
    renderApp('/login');
    await screen.findByText('Welcome back');

    logIn();

    expect(await screen.findByText('Hello, Aarav Patel')).toBeTruthy();
    expect(where()).toBe('/app');
    expect(bodyOf('POST /auth/login')).toEqual({
      email: 'founder@demo.fundbridge',
      password: 'Demo@12345',
    });
  });

  it('asks for the two-factor code, then logs in with it', async () => {
    loggedOut();
    route('POST /auth/login', () => ok({ needsTotp: true, tempToken: 'temp-1' }));
    route('POST /auth/login/totp', () => ok({ accessToken: 'a1', user: founder }));
    route('GET /me', () => ok(founder));
    renderApp('/login');
    await screen.findByText('Welcome back');

    logIn();
    await screen.findByText('Two-factor code');
    expect(where()).toBe('/login'); // not logged in yet

    fireEvent.change(screen.getByLabelText(/6 digit code/), { target: { value: '123456' } });
    fireEvent.click(screen.getByRole('button', { name: 'Log in' }));

    expect(await screen.findByText('Hello, Aarav Patel')).toBeTruthy();
    expect(bodyOf('POST /auth/login/totp')).toEqual({ tempToken: 'temp-1', code: '123456' });
  });
});

describe('logout', () => {
  it('ends the session and goes to /login', async () => {
    loggedIn();
    route('POST /auth/logout', () => ok({}));
    renderApp('/app');
    await screen.findByText('Hello, Aarav Patel');

    fireEvent.click(screen.getByRole('button', { name: 'Log out' }));

    expect(await screen.findByText('Welcome back')).toBeTruthy();
    expect(where()).toBe('/login');
  });

  it('keeps the user logged in and shows an error when logout fails', async () => {
    loggedIn();
    route('POST /auth/logout', () => {
      throw new TypeError('Failed to fetch');
    });
    renderApp('/app');
    await screen.findByText('Hello, Aarav Patel');

    fireEvent.click(screen.getByRole('button', { name: 'Log out' }));

    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toBe("Couldn't log out. Check your connection and try again.");
    expect(screen.getByText('Hello, Aarav Patel')).toBeTruthy();
    expect(where()).toBe('/app');
    expect(screen.getByRole('button', { name: 'Log out' })).toHaveProperty('disabled', false);
  });

  it('counts a server error as a failed logout too', async () => {
    loggedIn();
    route('POST /auth/logout', () => fail(500, 'INTERNAL_ERROR'));
    renderApp('/app');
    await screen.findByText('Hello, Aarav Patel');

    fireEvent.click(screen.getByRole('button', { name: 'Log out' }));

    expect((await screen.findByRole('alert')).textContent).toContain("Couldn't log out");
    expect(where()).toBe('/app');
  });

  it('treats "the server no longer knows this session" as logged out', async () => {
    loggedIn();
    // First the logout call is refused, then the refresh that follows is refused too
    let refreshCalls = 0;
    route('POST /auth/refresh', () => {
      refreshCalls += 1;
      return refreshCalls === 1 ? ok({ accessToken: 'a1' }) : fail(401, 'INVALID_REFRESH_TOKEN');
    });
    route('POST /auth/logout', () => fail(401, 'SESSION_ENDED'));
    renderApp('/app');
    await screen.findByText('Hello, Aarav Patel');

    fireEvent.click(screen.getByRole('button', { name: 'Log out' }));

    expect(await screen.findByText('Welcome back')).toBeTruthy();
  });
});

describe('protected page', () => {
  it('sends a logged-out visitor to /login and back to the same page, with query and hash', async () => {
    loggedOut();
    route('POST /auth/login', () => ok({ accessToken: 'a1', user: founder }));
    route('GET /me', () => ok(founder));
    renderApp('/app?tab=team#invites');

    expect(await screen.findByText('Welcome back')).toBeTruthy();
    expect(where()).toBe('/login');

    logIn();

    expect(await screen.findByText('Hello, Aarav Patel')).toBeTruthy();
    expect(where()).toBe('/app?tab=team#invites');
  });
});

describe('login when the profile cannot be read', () => {
  it('tries /me once more and then logs in', async () => {
    loggedOut();
    route('POST /auth/login', () => ok({ accessToken: 'a1', user: founder }));
    let meCalls = 0;
    route('GET /me', () => {
      meCalls += 1;
      return meCalls === 1 ? fail(500, 'INTERNAL_ERROR') : ok(founder);
    });
    renderApp('/login');
    await screen.findByText('Welcome back');

    logIn();

    expect(await screen.findByText('Hello, Aarav Patel')).toBeTruthy();
    expect(meCalls).toBe(2);
  });

  it('ends the session and shows an error when it fails twice, never looking logged in', async () => {
    loggedOut();
    route('POST /auth/login', () => ok({ accessToken: 'a1', user: founder }));
    let meCalls = 0;
    route('GET /me', () => {
      meCalls += 1;
      return fail(500, 'INTERNAL_ERROR');
    });
    route('POST /auth/logout', () => ok({}));
    renderApp('/login');
    await screen.findByText('Welcome back');

    logIn();

    expect((await screen.findByRole('alert')).textContent).toBeTruthy();
    expect(meCalls).toBe(2);
    expect(where()).toBe('/login');
    expect(screen.getByTestId('who').textContent).toBe('nobody');
    expect(screen.queryByText('Hello, Aarav Patel')).toBeNull();
    // the server session is ended too, so a reload does not log the person in
    expect(fetchMock.mock.calls.some(([url]) => url === '/api/v1/auth/logout')).toBe(true);
  });
});

describe('another tab logged in as someone else', () => {
  it('clears this tab and reloads, instead of acting as the other user', async () => {
    let refreshes = 0;
    let expired = false;
    route('POST /auth/refresh', () => {
      refreshes += 1;
      return ok({ accessToken: jwtFor(refreshes === 1 ? 'u1' : 'someone-else') });
    });
    route('GET /me', () => (expired ? fail(401, 'INVALID_TOKEN') : ok(founder)));
    renderApp('/app');
    await screen.findByText('Hello, Aarav Patel');

    expired = true;
    await expect(apiFetch('/me')).rejects.toMatchObject({ code: 'USER_CHANGED' });

    expect(reloadPage).toHaveBeenCalledTimes(1);
    expect(await screen.findByText('Welcome back')).toBeTruthy(); // nobody is shown any more
    expect(screen.getByTestId('who').textContent).toBe('nobody');
  });
});

describe('password reset', () => {
  it('forgets the logged-in user and goes to /login with the "Password changed" message', async () => {
    loggedIn();
    route('POST /auth/reset-password', () => ok({}));
    renderApp('/reset-password?token=abc');
    await screen.findByText('Choose a new password');
    await waitFor(() =>
      expect(screen.getByTestId('who').textContent).toBe('founder@demo.fundbridge'),
    );

    fireEvent.change(screen.getByLabelText('New password'), {
      target: { value: 'Another-Pass-123' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Change password' }));

    expect((await screen.findByRole('status')).textContent).toContain('Password changed');
    expect(where()).toBe('/login'); // not sent on to /app
    expect(screen.getByTestId('who').textContent).toBe('nobody');
  });
});
