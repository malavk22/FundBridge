import { generateSecret, generateSync } from 'otplib';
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

async function setupFor(role: 'FOUNDER_OWNER' | 'ADMIN' = 'FOUNDER_OWNER') {
  const { user } = await createUser({ role });
  // An admin cannot log in without 2FA, so turn it on directly for that case
  if (role === 'ADMIN') {
    const { encrypt } = await import('../../lib/crypto.js');
    const secret = generateSecret();
    await prisma.user.update({
      where: { id: user.id },
      data: { totpEnabled: true, totpSecretEnc: encrypt(secret) },
    });
    return { user, secret, accessToken: '' };
  }
  const { accessToken } = await loginAs(user.email);
  return { user, secret: '', accessToken };
}

describe('2FA setup and enable', () => {
  it('returns an otpauth URL, keeps the secret encrypted, and is not on yet', async () => {
    const { user, accessToken } = await setupFor();
    const res = await api()
      .post('/api/v1/auth/totp/setup')
      .set('Authorization', bearer(accessToken));
    expect(res.status).toBe(200);
    expect(res.body.data.otpauthUrl).toMatch(/^otpauth:\/\/totp\/FundBridge/);
    expect(Object.keys(res.body.data)).toEqual(['otpauthUrl']);

    const stored = await prisma.user.findUniqueOrThrow({ where: { id: user.id } });
    expect(stored.totpEnabled).toBe(false);
    expect(res.body.data.otpauthUrl).not.toContain(stored.totpSecretEnc!);
    expect(res.body.data.otpauthUrl).toContain(decrypt(stored.totpSecretEnc!));
  });

  it('refuses enable with a wrong code, accepts a right one and gives 8 backup codes', async () => {
    const { user, accessToken } = await setupFor();
    await api().post('/api/v1/auth/totp/setup').set('Authorization', bearer(accessToken));
    const secret = decrypt(
      (await prisma.user.findUniqueOrThrow({ where: { id: user.id } })).totpSecretEnc!,
    );

    const bad = await api()
      .post('/api/v1/auth/totp/enable')
      .set('Authorization', bearer(accessToken))
      .send({ password: TEST_PASSWORD, code: '000000' });
    expect(bad.status).toBe(400);

    const good = await api()
      .post('/api/v1/auth/totp/enable')
      .set('Authorization', bearer(accessToken))
      .send({ password: TEST_PASSWORD, code: generateSync({ secret }) });
    expect(good.status).toBe(200);
    expect(good.body.data.backupCodes).toHaveLength(8);
    expect(good.body.data.backupCodes[0]).toMatch(/^[0-9a-f]{5}-[0-9a-f]{5}$/);
    expect((await prisma.user.findUniqueOrThrow({ where: { id: user.id } })).totpEnabled).toBe(
      true,
    );

    const stored = await prisma.backupCode.findMany({ where: { userId: user.id } });
    expect(stored).toHaveLength(8);
    expect(stored.every((row) => /^[0-9a-f]{64}$/.test(row.codeHash))).toBe(true);
  });

  it('refuses enable without the right password, and counts it toward the lockout', async () => {
    const { user, accessToken } = await setupFor();
    await api().post('/api/v1/auth/totp/setup').set('Authorization', bearer(accessToken));
    const find = () => prisma.user.findUniqueOrThrow({ where: { id: user.id } });
    const code = generateSync({ secret: decrypt((await find()).totpSecretEnc!) });
    const enable = (body: object) =>
      api().post('/api/v1/auth/totp/enable').set('Authorization', bearer(accessToken)).send(body);

    expect((await enable({ code })).body.error.code).toBe('VALIDATION_ERROR');
    const wrong = await enable({ password: 'Wrong-password-1', code });
    expect([wrong.status, wrong.body.error.code]).toEqual([400, 'WRONG_PASSWORD']);
    expect(await find()).toMatchObject({ totpEnabled: false, failedLoginCount: 1 });
  });

  it('refuses enable before setup', async () => {
    const { accessToken } = await setupFor();
    const res = await api()
      .post('/api/v1/auth/totp/enable')
      .set('Authorization', bearer(accessToken))
      .send({ password: TEST_PASSWORD, code: '123456' });
    expect(res.body.error.code).toBe('TOTP_NOT_SET_UP');
  });

  it('needs a login', async () => {
    expect((await api().post('/api/v1/auth/totp/setup')).status).toBe(401);
  });
});

describe('2FA disable', () => {
  async function userWithTotpOn() {
    const { user, accessToken } = await setupFor();
    await api().post('/api/v1/auth/totp/setup').set('Authorization', bearer(accessToken));
    const secret = decrypt(
      (await prisma.user.findUniqueOrThrow({ where: { id: user.id } })).totpSecretEnc!,
    );
    await api()
      .post('/api/v1/auth/totp/enable')
      .set('Authorization', bearer(accessToken))
      .send({ password: TEST_PASSWORD, code: generateSync({ secret }) });
    return { user, accessToken, secret };
  }
  const disable = (token: string, body: object) =>
    api().post('/api/v1/auth/totp/disable').set('Authorization', bearer(token)).send(body);

  it('needs the password and a current code', async () => {
    const { user, accessToken, secret } = await userWithTotpOn();
    expect(
      (await disable(accessToken, { password: 'Wrong-password-1', code: generateSync({ secret }) }))
        .status,
    ).toBe(400);
    expect((await disable(accessToken, { password: TEST_PASSWORD, code: '000000' })).status).toBe(
      400,
    );
    expect((await prisma.user.findUniqueOrThrow({ where: { id: user.id } })).totpEnabled).toBe(
      true,
    );

    expect(
      (await disable(accessToken, { password: TEST_PASSWORD, code: generateSync({ secret }) }))
        .status,
    ).toBe(204);
    const stored = await prisma.user.findUniqueOrThrow({ where: { id: user.id } });
    expect(stored.totpEnabled).toBe(false);
    expect(stored.totpSecretEnc).toBeNull();
    expect(await prisma.backupCode.count({ where: { userId: user.id } })).toBe(0);
  });

  it('counts wrong answers toward the lockout', async () => {
    const { user, accessToken } = await userWithTotpOn();
    await disable(accessToken, { password: 'Wrong-password-1', code: '000000' });
    expect((await prisma.user.findUniqueOrThrow({ where: { id: user.id } })).failedLoginCount).toBe(
      1,
    );
  });

  it('is not allowed for an admin', async () => {
    const { user, secret } = await setupFor('ADMIN');
    // build an access token for the admin straight from a session
    const { createSession } = await import('./session.service.js');
    const tokens = await createSession(user, { ip: null, userAgent: null });
    const res = await disable(tokens.accessToken, {
      password: TEST_PASSWORD,
      code: generateSync({ secret }),
    });
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('TOTP_REQUIRED');
  });
});
