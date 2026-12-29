import { beforeEach, describe, expect, it } from 'vitest';
import { prisma } from '../../lib/prisma.js';
import {
  api,
  bearer,
  createUser,
  CSRF_HEADER,
  loginAs,
  refreshCookieFrom,
  resetDatabase,
} from '../../test/helpers.js';
import { mailsTo } from '../../test/mailbox.js';

beforeEach(resetDatabase);

const refresh = (cookie: string) =>
  api().post('/api/v1/auth/refresh').set(CSRF_HEADER).set('Cookie', cookie);

async function loggedInUser() {
  const { user } = await createUser();
  const tokens = await loginAs(user.email);
  return { user, ...tokens };
}

describe('POST /auth/refresh', () => {
  it('gives a new access token and a new refresh cookie', async () => {
    const { cookie } = await loggedInUser();
    const res = await refresh(cookie);
    expect(res.status).toBe(200);
    expect(res.body.data.accessToken).toBeTruthy();
    expect(refreshCookieFrom(res)).toBeTruthy();
    expect(refreshCookieFrom(res)).not.toBe(cookie);
  });

  it('keeps the same family when it rotates', async () => {
    const { user, cookie } = await loggedInUser();
    await refresh(cookie);
    const sessions = await prisma.session.findMany({ where: { userId: user.id } });
    expect(sessions).toHaveLength(2);
    expect(new Set(sessions.map((s) => s.familyId)).size).toBe(1);
  });

  it('needs the X-Requested-With header', async () => {
    const { cookie } = await loggedInUser();
    const res = await api().post('/api/v1/auth/refresh').set('Cookie', cookie);
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('CSRF_CHECK_FAILED');
  });

  it('refuses without a cookie, with a made-up token, and with an expired session', async () => {
    expect((await api().post('/api/v1/auth/refresh').set(CSRF_HEADER)).status).toBe(401);
    expect((await refresh('refresh_token=made-up')).status).toBe(401);

    const { cookie } = await loggedInUser();
    await prisma.session.updateMany({ data: { expiresAt: new Date(Date.now() - 1000) } });
    expect((await refresh(cookie)).status).toBe(401);
  });

  it('allows an old token again inside the 20 second grace period (two tabs)', async () => {
    const { cookie } = await loggedInUser();
    expect((await refresh(cookie)).status).toBe(200);
    expect((await refresh(cookie)).status).toBe(200);
  });

  it('survives two refreshes at the same moment', async () => {
    const { user, cookie } = await loggedInUser();
    const [a, b] = await Promise.all([refresh(cookie), refresh(cookie)]);
    expect([a.status, b.status]).toEqual([200, 200]);
    expect(mailsTo(user.email)).toHaveLength(0);
    expect(await prisma.auditEvent.count({ where: { action: 'AUTH_REFRESH_REUSE' } })).toBe(0);
  });

  it('treats an old token used after the grace period as theft: ends the device and emails', async () => {
    const { user, cookie } = await loggedInUser();
    const rotated = await refresh(cookie);
    const newCookie = refreshCookieFrom(rotated)!;
    await prisma.session.updateMany({ data: { rotatedAt: new Date(Date.now() - 21_000) } });

    const reuse = await refresh(cookie);
    expect(reuse.status).toBe(401);
    expect(mailsTo(user.email)).toHaveLength(1);
    expect(await prisma.auditEvent.count({ where: { action: 'AUTH_REFRESH_REUSE' } })).toBe(1);

    // the thief's token and the real user's newest token are both dead now
    expect((await refresh(newCookie)).status).toBe(401);
    expect(await prisma.session.count({ where: { userId: user.id, revokedAt: null } })).toBe(0);
  });

  it('does not touch the other devices of the user when one family is ended', async () => {
    const { user, cookie } = await loggedInUser();
    const other = await loginAs(user.email);
    await refresh(cookie);
    await prisma.session.updateMany({
      where: { rotatedAt: { not: null } },
      data: { rotatedAt: new Date(Date.now() - 60_000) },
    });
    expect((await refresh(cookie)).status).toBe(401);
    expect((await refresh(other.cookie)).status).toBe(200);
  });

  it('does not allow the grace period after logout', async () => {
    const { cookie, accessToken } = await loggedInUser();
    const rotated = await refresh(cookie);
    const logout = await api()
      .post('/api/v1/auth/logout')
      .set('Authorization', bearer(rotated.body.data.accessToken));
    expect(logout.status).toBe(204);
    // the old token was rotated a moment ago, but the device has logged out
    expect((await refresh(cookie)).status).toBe(401);
    expect(accessToken).toBeTruthy();
  });

  it('refuses a user that was suspended', async () => {
    const { user, cookie } = await loggedInUser();
    await prisma.user.update({ where: { id: user.id }, data: { status: 'SUSPENDED' } });
    expect((await refresh(cookie)).status).toBe(403);
  });
});

describe('logout, logout-all and sessions', () => {
  it('logout ends this device at once: its access token stops working', async () => {
    const { accessToken } = await loggedInUser();
    expect(
      (await api().post('/api/v1/auth/logout').set('Authorization', bearer(accessToken))).status,
    ).toBe(204);
    expect(
      (await api().get('/api/v1/auth/sessions').set('Authorization', bearer(accessToken))).status,
    ).toBe(401);
  });

  it('logout clears the cookie and kills its refresh token', async () => {
    const { accessToken, cookie } = await loggedInUser();
    const res = await api().post('/api/v1/auth/logout').set('Authorization', bearer(accessToken));
    expect((res.headers['set-cookie'] as unknown as string[])[0]).toMatch(/refresh_token=;/);
    expect((await refresh(cookie)).status).toBe(401);
  });

  it('logout keeps the other devices logged in, logout-all ends all of them', async () => {
    const { user, accessToken } = await loggedInUser();
    const other = await loginAs(user.email);

    await api().post('/api/v1/auth/logout').set('Authorization', bearer(accessToken));
    expect(
      (await api().get('/api/v1/auth/sessions').set('Authorization', bearer(other.accessToken)))
        .status,
    ).toBe(200);

    await api().post('/api/v1/auth/logout-all').set('Authorization', bearer(other.accessToken));
    expect(
      (await api().get('/api/v1/auth/sessions').set('Authorization', bearer(other.accessToken)))
        .status,
    ).toBe(401);
    expect(await prisma.session.count({ where: { userId: user.id, revokedAt: null } })).toBe(0);
  });

  it('lists one row per device and marks the current one', async () => {
    const { user, accessToken, cookie } = await loggedInUser();
    await loginAs(user.email);
    // after a refresh, two tokens of one device are active for a moment
    const rotated = await refresh(cookie);
    await refresh(cookie);

    const res = await api()
      .get('/api/v1/auth/sessions')
      .set('Authorization', bearer(rotated.body.data.accessToken));
    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(2);
    expect(res.body.data.filter((s: { current: boolean }) => s.current)).toHaveLength(1);
    expect(accessToken).toBeTruthy();
  });

  it('one user cannot see the sessions of another', async () => {
    const a = await loggedInUser();
    const b = await createUser();
    await loginAs(b.user.email);
    const res = await api()
      .get('/api/v1/auth/sessions')
      .set('Authorization', bearer(a.accessToken));
    expect(res.body.data).toHaveLength(1);
  });
});
