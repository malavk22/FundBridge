import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  ApiError,
  apiFetch,
  setAccessToken,
  setCurrentUserId,
  setOnLoggedOut,
  setOnUserChanged,
} from './api';

const fetchMock = vi.fn();

function reply(status: number, body: unknown) {
  return new Response(JSON.stringify(body), { status });
}
// An access token has three parts; the middle one holds the user id ("sub")
const jwtFor = (sub: string) =>
  `header.${btoa(JSON.stringify({ sub })).replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_')}.signature`;

const ok = (data: unknown) => reply(200, { data });
const fail = (status: number, code: string) => reply(status, { error: { code, message: code } });

// The path of each call to fetch, in order, for example ['/api/v1/me', '/api/v1/auth/refresh']
const paths = () => fetchMock.mock.calls.map((call) => call[0]);
const tokenSentOn = (callIndex: number) => fetchMock.mock.calls[callIndex][1].headers.Authorization;

beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal('fetch', fetchMock);
  setAccessToken(null);
  setCurrentUserId(null);
  setOnLoggedOut(() => {});
  setOnUserChanged(() => {});
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('apiFetch', () => {
  it('sends the access token and the CSRF header', async () => {
    setAccessToken('token-1');
    fetchMock.mockResolvedValueOnce(ok({ id: 1 }));

    const data = await apiFetch('/me');

    expect(data).toEqual({ id: 1 });
    expect(tokenSentOn(0)).toBe('Bearer token-1');
    expect(fetchMock.mock.calls[0][1].headers['X-Requested-With']).toBe('fundbridge');
  });

  it('on a 401 it refreshes the token and retries the request once', async () => {
    setAccessToken('old');
    fetchMock
      .mockResolvedValueOnce(fail(401, 'INVALID_TOKEN'))
      .mockResolvedValueOnce(ok({ accessToken: 'new' }))
      .mockResolvedValueOnce(ok({ id: 1 }));

    const data = await apiFetch('/me');

    expect(data).toEqual({ id: 1 });
    expect(paths()).toEqual(['/api/v1/me', '/api/v1/auth/refresh', '/api/v1/me']);
    expect(tokenSentOn(0)).toBe('Bearer old');
    expect(tokenSentOn(2)).toBe('Bearer new');
  });

  it('refreshes with the cookie and the CSRF header', async () => {
    fetchMock
      .mockResolvedValueOnce(fail(401, 'UNAUTHENTICATED'))
      .mockResolvedValueOnce(ok({ accessToken: 'new' }))
      .mockResolvedValueOnce(ok({}));

    await apiFetch('/me');

    const [, refreshInit] = fetchMock.mock.calls[1];
    expect(refreshInit.method).toBe('POST');
    expect(refreshInit.credentials).toBe('include');
    expect(refreshInit.headers['X-Requested-With']).toBe('fundbridge');
  });

  it('works after a page reload, when there is no access token yet', async () => {
    fetchMock
      .mockResolvedValueOnce(fail(401, 'UNAUTHENTICATED'))
      .mockResolvedValueOnce(ok({ accessToken: 'fresh' }))
      .mockResolvedValueOnce(ok({ id: 2 }));

    expect(await apiFetch('/me')).toEqual({ id: 2 });
    expect(tokenSentOn(2)).toBe('Bearer fresh');
  });

  it('does not retry more than once when the second try is also a 401', async () => {
    fetchMock
      .mockResolvedValueOnce(fail(401, 'INVALID_TOKEN'))
      .mockResolvedValueOnce(ok({ accessToken: 'new' }))
      .mockResolvedValueOnce(fail(401, 'SESSION_ENDED'));

    await expect(apiFetch('/me')).rejects.toMatchObject({ status: 401, code: 'SESSION_ENDED' });
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  it('several requests that fail together share one refresh call', async () => {
    setAccessToken('old');
    fetchMock.mockImplementation(async (url: string, init: RequestInit) => {
      if (url === '/api/v1/auth/refresh') return ok({ accessToken: 'new' });
      const sent = (init.headers as Record<string, string>).Authorization;
      return sent === 'Bearer new' ? ok({ url }) : fail(401, 'INVALID_TOKEN');
    });

    const results = await Promise.all([apiFetch('/a'), apiFetch('/b'), apiFetch('/c')]);

    expect(results).toEqual([{ url: '/api/v1/a' }, { url: '/api/v1/b' }, { url: '/api/v1/c' }]);
    expect(paths().filter((path) => path === '/api/v1/auth/refresh')).toHaveLength(1);
  });

  it('when the refresh is refused it logs out and throws the original 401', async () => {
    const loggedOut = vi.fn();
    setOnLoggedOut(loggedOut);
    setAccessToken('old');
    fetchMock
      .mockResolvedValueOnce(fail(401, 'INVALID_TOKEN'))
      .mockResolvedValueOnce(fail(401, 'INVALID_REFRESH_TOKEN'));

    await expect(apiFetch('/me')).rejects.toMatchObject({ status: 401, code: 'INVALID_TOKEN' });

    expect(loggedOut).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledTimes(2); // no retry
    // the old token is gone: the next request goes out without it
    fetchMock.mockResolvedValueOnce(fail(401, 'UNAUTHENTICATED'));
    fetchMock.mockResolvedValueOnce(fail(401, 'INVALID_REFRESH_TOKEN'));
    await apiFetch('/me').catch(() => {});
    expect(tokenSentOn(2)).toBeUndefined();
  });

  it('a network error during the refresh does not log the user out', async () => {
    const loggedOut = vi.fn();
    setOnLoggedOut(loggedOut);
    fetchMock
      .mockResolvedValueOnce(fail(401, 'INVALID_TOKEN'))
      .mockRejectedValueOnce(new TypeError('Failed to fetch'));

    await expect(apiFetch('/me')).rejects.toMatchObject({ code: 'NETWORK_ERROR' });
    expect(loggedOut).not.toHaveBeenCalled();
  });

  it('does not refresh for errors other than 401', async () => {
    fetchMock.mockResolvedValueOnce(fail(403, 'FORBIDDEN'));

    await expect(apiFetch('/orgs/1')).rejects.toBeInstanceOf(ApiError);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('can refresh again later, after an earlier refresh finished', async () => {
    fetchMock
      .mockResolvedValueOnce(fail(401, 'INVALID_TOKEN'))
      .mockResolvedValueOnce(ok({ accessToken: 'one' }))
      .mockResolvedValueOnce(ok({}))
      .mockResolvedValueOnce(fail(401, 'INVALID_TOKEN'))
      .mockResolvedValueOnce(ok({ accessToken: 'two' }))
      .mockResolvedValueOnce(ok({}));

    await apiFetch('/me');
    await apiFetch('/me');

    expect(paths().filter((path) => path === '/api/v1/auth/refresh')).toHaveLength(2);
    expect(tokenSentOn(5)).toBe('Bearer two');
  });
});

describe('a refresh for a different user (another tab logged in as someone else)', () => {
  it('does not retry the request, drops the token and tells the app', async () => {
    const changed = vi.fn();
    setOnUserChanged(changed);
    setCurrentUserId('u1');
    setAccessToken(jwtFor('u1'));
    fetchMock
      .mockResolvedValueOnce(fail(401, 'INVALID_TOKEN'))
      .mockResolvedValueOnce(ok({ accessToken: jwtFor('u2') }));

    await expect(apiFetch('/me')).rejects.toMatchObject({ status: 401, code: 'USER_CHANGED' });

    expect(fetchMock).toHaveBeenCalledTimes(2); // the request and the refresh, no retry
    expect(changed).toHaveBeenCalledTimes(1);
    // the other person's token was not kept
    fetchMock.mockResolvedValueOnce(ok({}));
    await apiFetch('/x');
    expect(tokenSentOn(2)).toBeUndefined();
  });

  it('stops every request that was waiting for that refresh, and tells the app once', async () => {
    const changed = vi.fn();
    setOnUserChanged(changed);
    setCurrentUserId('u1');
    setAccessToken(jwtFor('u1'));
    fetchMock.mockImplementation(async (url: string) =>
      url === '/api/v1/auth/refresh'
        ? ok({ accessToken: jwtFor('u2') })
        : fail(401, 'INVALID_TOKEN'),
    );

    const results = await Promise.allSettled([apiFetch('/a'), apiFetch('/b')]);

    expect(results.map((result) => result.status)).toEqual(['rejected', 'rejected']);
    expect(changed).toHaveBeenCalledTimes(1);
    expect(paths().filter((path) => path !== '/api/v1/auth/refresh')).toEqual([
      '/api/v1/a',
      '/api/v1/b',
    ]);
  });

  it('carries on as usual when the refresh is for the same user', async () => {
    const changed = vi.fn();
    setOnUserChanged(changed);
    setCurrentUserId('u1');
    fetchMock
      .mockResolvedValueOnce(fail(401, 'INVALID_TOKEN'))
      .mockResolvedValueOnce(ok({ accessToken: jwtFor('u1') }))
      .mockResolvedValueOnce(ok({ id: 'u1' }));

    expect(await apiFetch('/me')).toEqual({ id: 'u1' });
    expect(changed).not.toHaveBeenCalled();
  });
});
