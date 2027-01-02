import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, render, configure } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { afterEach, beforeEach, expect, vi } from 'vitest';
import App from '../App';
import { AuthProvider } from '../auth/AuthContext';
import { setAccessToken, setCurrentUserId } from '../lib/api';
import { backendProblem } from './backendSchemas';

// A fake backend for page tests. route('GET /me', () => ok(user)) answers one call.
// A call nobody described fails the test, so a page cannot call the server by accident.
export const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status });
export const ok = (data: unknown) => json(200, { data });
export const fail = (status: number, code: string, message = code) =>
  json(status, { error: { code, message } });

type Answer = (body: unknown) => Response;
const routes = new Map<string, Answer>();
// The first page of a test file can take over a second to show on a busy computer
configure({ asyncUtilTimeout: 4000 });
vi.setConfig({ testTimeout: 15_000 });

export const calls: { key: string; body: unknown }[] = [];
// Saves the real backend would answer with 400. Any entry fails the test, see afterEach.
const refused: string[] = [];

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

// Real UUIDs, because the backend schemas check them
const uuid = (n: number) => `00000000-0000-4000-8000-00000000000${n}`;
export const ids = {
  s1: uuid(1),
  s2: uuid(2),
  s3: uuid(3),
  st1: uuid(4),
  st2: uuid(5),
  l1: uuid(6),
};

export const lookups = {
  locations: [{ id: ids.l1, state: 'Gujarat', city: 'Ahmedabad' }],
  sectors: [
    { id: ids.s1, name: 'AgriTech', parentId: null },
    { id: ids.s2, name: 'Soil sensors', parentId: ids.s1 },
    { id: ids.s3, name: 'FinTech', parentId: null },
  ],
  stages: [
    { id: ids.st1, code: 'IDEA', label: 'Idea', sortOrder: 1 },
    { id: ids.st2, code: 'SEED', label: 'Seed', sortOrder: 3 },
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
  refused.length = 0;
  setAccessToken(null);
  setCurrentUserId(null);
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string, init?: RequestInit) => {
      const key = `${init?.method ?? 'GET'} ${url}`;
      const body = init?.body ? JSON.parse(String(init.body)) : undefined;
      calls.push({ key, body });
      const problem = backendProblem(key, body);
      if (problem) refused.push(problem);
      const answer = routes.get(key);
      if (!answer) throw new Error(`unexpected request: ${key}`);
      return answer(body);
    }),
  );
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  expect(refused, 'the real backend would refuse this save').toEqual([]);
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
