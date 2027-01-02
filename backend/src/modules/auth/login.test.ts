import { generateSync } from 'otplib';
import { beforeEach, describe, expect, it } from 'vitest';
import { decrypt } from '../../lib/crypto.js';
import { prisma } from '../../lib/prisma.js';
import {
  api,
  bearer,
  createUser,
  loginAs,
  resetDatabase,
  TEST_PASSWORD,
} from '../../test/helpers.js';

beforeEach(resetDatabase);

const login = (email: string, password: string) =>
  api().post('/api/v1/auth/login').send({ email, password });

describe('POST /auth/login', () => {
  it('logs in, returns an access token and sets a safe refresh cookie', async () => {
    const { user } = await createUser();
    const res = await login(user.email, TEST_PASSWORD);
    expect(res.status).toBe(200);
    expect(res.body.data.accessToken).toBeTruthy();
    expect(res.body.data.user).toEqual({
      id: user.id,
      email: user.email,
      fullName: user.fullName,
      role: 'FOUNDER_OWNER',
      totpEnabled: false,
    });
    expect(JSON.stringify(res.body)).not.toContain('passwordHash');

    const cookie = (res.headers['set-cookie'] as unknown as string[])[0];
    expect(cookie).toMatch(/^refresh_token=/);
    expect(cookie).toMatch(/HttpOnly/);
    expect(cookie).toMatch(/Secure/);
    expect(cookie).toMatch(/SameSite=Strict/);
    expect(cookie).toMatch(/Path=\/api\/v1\/auth/);
    expect(res.body.data.refreshToken).toBeUndefined();
  });

  it('stores only a hash of the refresh token', async () => {
    const { user } = await createUser();
    const res = await login(user.email, TEST_PASSWORD);
    const token = (res.headers['set-cookie'] as unknown as string[])[0].split(';')[0].split('=')[1];
    const session = await prisma.session.findFirstOrThrow({ where: { userId: user.id } });
    expect(session.refreshTokenHash).not.toBe(token);
    expect(session.refreshTokenHash).toMatch(/^[0-9a-f]{64}$/);
  });

  it('gives the same answer for a wrong password and an unknown email', async () => {
    const { user } = await createUser();
    const wrongPassword = await login(user.email, 'Wrong-password-1');
    const unknownEmail = await login('nobody@example.com', 'Wrong-password-1');
    expect(wrongPassword.status).toBe(401);
    expect(unknownEmail.status).toBe(401);
    expect(wrongPassword.body).toEqual(unknownEmail.body);
  });

  it('refuses an unverified email and a suspended account', async () => {
    const unverified = await createUser({ verified: false });
    const suspended = await createUser({ status: 'SUSPENDED' });
    expect((await login(unverified.user.email, TEST_PASSWORD)).body.error.code).toBe(
      'EMAIL_NOT_VERIFIED',
    );
    expect((await login(suspended.user.email, TEST_PASSWORD)).body.error.code).toBe(
      'ACCOUNT_SUSPENDED',
    );
  });

  it('does not reveal the status of an account when the password is wrong', async () => {
    const { user } = await createUser({ status: 'SUSPENDED' });
    expect((await login(user.email, 'Wrong-password-1')).body.error.code).toBe(
      'INVALID_CREDENTIALS',
    );
  });

  it('refuses an admin or verifier that has no 2FA yet', async () => {
    for (const role of ['ADMIN', 'VERIFIER'] as const) {
      const { user } = await createUser({ role });
      const res = await login(user.email, TEST_PASSWORD);
      expect(res.status).toBe(403);
      expect(res.body.error.code).toBe('TOTP_SETUP_REQUIRED');
    }
  });

  it('locks the account after 5 wrong passwords, even for the right one', async () => {
    const { user } = await createUser();
    for (let i = 0; i < 5; i += 1) await login(user.email, 'Wrong-password-1');

    const res = await login(user.email, TEST_PASSWORD);
    expect(res.status).toBe(429);
    expect(res.body.error.code).toBe('ACCOUNT_LOCKED');

    const stored = await prisma.user.findUniqueOrThrow({ where: { id: user.id } });
    expect(stored.failedLoginCount).toBe(5);
    expect(stored.lockedUntil!.getTime()).toBeGreaterThan(Date.now());
    expect(await prisma.auditEvent.count({ where: { action: 'AUTH_ACCOUNT_LOCKED' } })).toBe(1);
  });

  it('lets the user in again when the lock has ended, and resets the counter', async () => {
    const { user } = await createUser();
    for (let i = 0; i < 5; i += 1) await login(user.email, 'Wrong-password-1');
    await prisma.user.update({
      where: { id: user.id },
      data: { lockedUntil: new Date(Date.now() - 1000) },
    });

    expect((await login(user.email, TEST_PASSWORD)).status).toBe(200);
    const stored = await prisma.user.findUniqueOrThrow({ where: { id: user.id } });
    expect(stored.failedLoginCount).toBe(0);
    expect(stored.lockedUntil).toBeNull();
  });

  it('limits login requests to 10 per email', async () => {
    for (let i = 0; i < 10; i += 1) await login('nobody@example.com', 'Wrong-password-1');
    const res = await login('nobody@example.com', 'Wrong-password-1');
    expect(res.status).toBe(429);
    expect(res.body.error.code).toBe('RATE_LIMITED');
    expect(res.headers['retry-after']).toBeDefined();
  });

  it('rejects broken input with 400', async () => {
    expect(
      (await api().post('/api/v1/auth/login').send({ email: 'not-an-email', password: 'x' }))
        .status,
    ).toBe(400);
    expect(
      (await api().post('/api/v1/auth/login').set('content-type', 'application/json').send('{bad'))
        .status,
    ).toBe(400);
  });
});

describe('protected routes', () => {
  it('refuse a missing or invalid token with 401', async () => {
    expect((await api().get('/api/v1/auth/sessions')).status).toBe(401);
    expect(
      (await api().get('/api/v1/auth/sessions').set('Authorization', bearer('junk'))).status,
    ).toBe(401);
  });

  it('stop working at once for a user that gets suspended', async () => {
    const { user } = await createUser();
    const { accessToken } = await loginAs(user.email);
    expect(
      (await api().get('/api/v1/auth/sessions').set('Authorization', bearer(accessToken))).status,
    ).toBe(200);

    await prisma.user.update({ where: { id: user.id }, data: { status: 'SUSPENDED' } });
    expect(
      (await api().get('/api/v1/auth/sessions').set('Authorization', bearer(accessToken))).status,
    ).toBe(403);
  });
});

describe('POST /auth/login/totp', () => {
  async function userWithTotp() {
    const { user } = await createUser();
    const { accessToken } = await loginAs(user.email);
    const setup = await api()
      .post('/api/v1/auth/totp/setup')
      .set('Authorization', bearer(accessToken));
    const secret = decrypt(
      (await prisma.user.findUniqueOrThrow({ where: { id: user.id } })).totpSecretEnc!,
    );
    expect(setup.body.data.otpauthUrl).toContain('otpauth://totp/');
    const enable = await api()
      .post('/api/v1/auth/totp/enable')
      .set('Authorization', bearer(accessToken))
      .send({ password: TEST_PASSWORD, code: generateSync({ secret }) });
    return { user, secret, backupCodes: enable.body.data.backupCodes as string[] };
  }

  it('asks for a code after the password, then logs in with a valid code', async () => {
    const { user, secret } = await userWithTotp();
    const first = await login(user.email, TEST_PASSWORD);
    expect(first.body.data.needsTotp).toBe(true);
    expect(first.body.data.accessToken).toBeUndefined();
    expect(first.headers['set-cookie']).toBeUndefined();

    const second = await api()
      .post('/api/v1/auth/login/totp')
      .send({ tempToken: first.body.data.tempToken, code: generateSync({ secret }) });
    expect(second.status).toBe(200);
    expect(second.body.data.accessToken).toBeTruthy();
  });

  it('refuses a wrong code and counts it toward the lockout', async () => {
    const { user } = await userWithTotp();
    const { tempToken } = (await login(user.email, TEST_PASSWORD)).body.data;
    const res = await api().post('/api/v1/auth/login/totp').send({ tempToken, code: '000000' });
    expect(res.status).toBe(401);
    expect((await prisma.user.findUniqueOrThrow({ where: { id: user.id } })).failedLoginCount).toBe(
      1,
    );
  });

  it('accepts a backup code once only', async () => {
    const { user, backupCodes } = await userWithTotp();
    expect(backupCodes).toHaveLength(8);
    const useCode = async () => {
      const { tempToken } = (await login(user.email, TEST_PASSWORD)).body.data;
      return api().post('/api/v1/auth/login/totp').send({ tempToken, backupCode: backupCodes[0] });
    };
    expect((await useCode()).status).toBe(200);
    expect((await useCode()).status).toBe(401);
  });

  it('refuses a password-only token that is not a totp token, and both code kinds together', async () => {
    const { user, secret } = await userWithTotp();
    const { accessToken } = await loginAs(user.email).catch(() => ({ accessToken: 'x' }));
    expect(
      (await api().post('/api/v1/auth/login/totp').send({ tempToken: accessToken, code: '123456' }))
        .status,
    ).toBe(401);
    const { tempToken } = (await login(user.email, TEST_PASSWORD)).body.data;
    const both = await api()
      .post('/api/v1/auth/login/totp')
      .send({ tempToken, code: generateSync({ secret }), backupCode: 'abcde-fghij' });
    expect(both.status).toBe(400);
  });
});
