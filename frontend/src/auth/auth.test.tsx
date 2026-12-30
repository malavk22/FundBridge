// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { setAccessToken } from '../lib/api';
import AppHomePage from '../pages/app/AppHomePage';
import LoginPage from '../pages/auth/LoginPage';
import { AuthProvider } from './AuthContext';
import { RedirectIfLoggedIn } from './RedirectIfLoggedIn';
import { RequireAuth } from './RequireAuth';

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

function renderApp(startAt: string) {
  return render(
    <QueryClientProvider client={new QueryClient()}>
      <AuthProvider>
        <MemoryRouter initialEntries={[startAt]}>
          <Where />
          <Routes>
            <Route element={<RedirectIfLoggedIn />}>
              <Route path="/login" element={<LoginPage />} />
            </Route>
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
