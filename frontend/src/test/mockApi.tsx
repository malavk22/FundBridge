import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, render } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { afterEach, beforeEach, vi } from 'vitest';
import App from '../App';
import { AuthProvider } from '../auth/AuthContext';
import { setAccessToken, setCurrentUserId } from '../lib/api';

// A fake backend for page tests. route('GET /me', () => ok(user)) answers one call.
// A call nobody described fails the test, so a page cannot call the server by accident.
export const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status });
export const ok = (data: unknown) => json(200, { data });
export const fail = (status: number, code: string, message = code) =>
  json(status, { error: { code, message } });

type Answer = (body: unknown) => Response;
const routes = new Map<string, Answer>();
export const calls: { key: string; body: unknown }[] = [];

export function route(key: string, answer: Answer) {
  const [method, path] = key.split(' ');
  routes.set(`${method} /api/v1${path}`, answer);
}

export const userFor = (role: string, org: { id: string; kind: string; name: string } | null) => ({
  id: 'u1',
  email: 'user@demo.fundbridge',
  fullName: 'Aarav Patel',
  role,
  totpEnabled: false,
  org: org && { ...org, slug: 'org' },
  permission: org ? 'OWNER' : null,
});

export const lookups = {
  locations: [{ id: 'l1', state: 'Gujarat', city: 'Ahmedabad' }],
  sectors: [
    { id: 's1', name: 'AgriTech', parentId: null },
    { id: 's2', name: 'Soil sensors', parentId: 's1' },
    { id: 's3', name: 'FinTech', parentId: null },
  ],
  stages: [
    { id: 'st1', code: 'IDEA', label: 'Idea', sortOrder: 1 },
    { id: 'st2', code: 'SEED', label: 'Seed', sortOrder: 3 },
  ],
};

// The refresh cookie works, and /me answers with the user the test gives
export function logIn(getUser: () => unknown) {
  route('POST /auth/refresh', () => ok({ accessToken: 'a1' }));
  route('GET /me', () => ok(getUser()));
  for (const [name, rows] of Object.entries(lookups)) route(`GET /lookups/${name}`, () => ok(rows));
}

beforeEach(() => {
  routes.clear();
  calls.length = 0;
  setAccessToken(null);
  setCurrentUserId(null);
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string, init?: RequestInit) => {
      const key = `${init?.method ?? 'GET'} ${url}`;
      const body = init?.body ? JSON.parse(String(init.body)) : undefined;
      calls.push({ key, body });
      const answer = routes.get(key);
      if (!answer) throw new Error(`unexpected request: ${key}`);
      return answer(body);
    }),
  );
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

export function renderApp(path: string) {
  return render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <AuthProvider>
        <RouterProvider
          router={createMemoryRouter([{ path: '*', element: <App /> }], { initialEntries: [path] })}
        />
      </AuthProvider>
    </QueryClientProvider>,
  );
}
