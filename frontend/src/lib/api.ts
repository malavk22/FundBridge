// One place for talking to the backend.
// The access token lives only in this variable (never in localStorage), so a script on the page
// cannot read it from storage. A page reload loses it, and refreshAccessToken gets a new one
// from the httpOnly refresh cookie.
export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
  ) {
    super(message);
  }
}

let accessToken: string | null = null;
let onLoggedOut: () => void = () => {};

export function setAccessToken(token: string | null) {
  accessToken = token;
}

// The auth context uses this to find out when the refresh cookie no longer works.
export function setOnLoggedOut(callback: () => void) {
  onLoggedOut = callback;
}

// The backend wants this header on every request that changes data (docs/06-security.md)
const BASE_HEADERS = { 'Content-Type': 'application/json', 'X-Requested-With': 'fundbridge' };

async function send(path: string, init: RequestInit): Promise<Response> {
  try {
    return await fetch(`/api/v1${path}`, { credentials: 'include', ...init });
  } catch {
    throw new ApiError(
      0,
      'NETWORK_ERROR',
      'Cannot reach the server. Check your connection and try again.',
    );
  }
}

async function readData<T>(response: Response): Promise<T> {
  const json = await response.json().catch(() => null);
  if (!response.ok) {
    throw new ApiError(
      response.status,
      json?.error?.code ?? 'UNKNOWN',
      json?.error?.message ?? 'Something went wrong. Try again.',
    );
  }
  return json?.data as T;
}

// For routes that need no login (sign-up, login, reset)
export async function postJson<T>(path: string, body: unknown): Promise<T> {
  const response = await send(path, {
    method: 'POST',
    headers: BASE_HEADERS,
    body: JSON.stringify(body),
  });
  return readData<T>(response);
}

// If several requests find an expired token at once, they all wait for one refresh call.
// The server rotates the refresh token on every call, so two parallel calls would look like theft.
let refreshing: Promise<boolean> | null = null;

// true: there is a new access token. false: the session is over (log in again).
// A network error or server error is thrown instead, because it does not mean the session ended.
export function refreshAccessToken(): Promise<boolean> {
  refreshing ??= doRefresh().finally(() => {
    refreshing = null;
  });
  return refreshing;
}

async function doRefresh(): Promise<boolean> {
  const response = await send('/auth/refresh', { method: 'POST', headers: BASE_HEADERS });
  if (response.status === 401 || response.status === 403) {
    accessToken = null;
    return false;
  }
  const data = await readData<{ accessToken: string }>(response);
  accessToken = data.accessToken;
  return true;
}

function withToken(options: RequestInit): RequestInit {
  const headers: Record<string, string> = { ...BASE_HEADERS };
  if (accessToken) headers.Authorization = `Bearer ${accessToken}`;
  return { ...options, headers };
}

// For routes that need a login. On a 401 it refreshes the token and tries again once.
export async function apiFetch<T>(path: string, options: RequestInit = {}): Promise<T> {
  const first = await send(path, withToken(options));
  if (first.status !== 401) return readData<T>(first);

  const refreshed = await refreshAccessToken();
  if (!refreshed) {
    onLoggedOut();
    return readData<T>(first); // throws the original 401
  }
  return readData<T>(await send(path, withToken(options)));
}
