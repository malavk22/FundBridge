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
// The user this tab is showing. The refresh cookie is shared by all tabs, so another tab can swap it.
let currentUserId: string | null = null;
let onUserChanged: () => void = () => {};

export function setAccessToken(token: string | null) {
  accessToken = token;
}

// The auth context uses this to find out when the refresh cookie no longer works.
export function setOnLoggedOut(callback: () => void) {
  onLoggedOut = callback;
}

export function setCurrentUserId(id: string | null) {
  currentUserId = id;
}

// The auth context uses this to clear the screen and reload when a refresh is for another user.
export function setOnUserChanged(callback: () => void) {
  onUserChanged = callback;
}

// The user id ("sub") inside an access token. Only read here, the server checks the signature.
function userIdOf(token: string): string | null {
  try {
    const payload = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    return JSON.parse(atob(payload)).sub ?? null;
  } catch {
    return null;
  }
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

// The options for a request with a JSON body, for apiFetch
export function jsonBody(method: 'POST' | 'PUT' | 'PATCH', body: unknown): RequestInit {
  return { method, body: JSON.stringify(body) };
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
  if (currentUserId && userIdOf(data.accessToken) !== currentUserId) {
    // Someone else logged in from another tab. Never carry on as that person: the request is not retried.
    accessToken = null;
    onUserChanged();
    throw new ApiError(
      401,
      'USER_CHANGED',
      'This account was changed in another tab. Reloading the page.',
    );
  }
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
