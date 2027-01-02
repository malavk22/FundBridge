import { beforeEach, describe, expect, it } from 'vitest';
import { prisma } from '../../lib/prisma.js';
import { sha256 } from '../../lib/tokens.js';
import {
  api,
  bearer,
  createUser,
  loginAs,
  resetDatabase,
  TEST_PASSWORD,
} from '../../test/helpers.js';
import { lastMailTo, mailsTo, tokenFromMail } from '../../test/mailbox.js';

beforeEach(resetDatabase);

const forgot = (email: string) => api().post('/api/v1/auth/forgot-password').send({ email });
const reset = (token: string, newPassword: string) =>
  api().post('/api/v1/auth/reset-password').send({ token, newPassword });

describe('forgot password', () => {
  it('emails a reset link', async () => {
    const { user } = await createUser();
    expect((await forgot(user.email)).status).toBe(200);
    expect(tokenFromMail(lastMailTo(user.email))).toBeTruthy();
  });

  it('answers 200 and sends nothing for an unknown email', async () => {
    const res = await forgot('nobody@example.com');
    expect(res.status).toBe(200);
    expect(mailsTo('nobody@example.com')).toHaveLength(0);
  });

  it('stores only a hash of the token', async () => {
    const { user } = await createUser();
    await forgot(user.email);
    const token = tokenFromMail(lastMailTo(user.email))!;
    const row = await prisma.passwordReset.findFirstOrThrow({ where: { userId: user.id } });
    expect(row.tokenHash).not.toBe(token);
  });

  it('is limited to 5 requests per hour per email', async () => {
    const { user } = await createUser();
    for (let i = 0; i < 5; i += 1) await forgot(user.email);
    expect((await forgot(user.email)).status).toBe(429);
  });

  it('only the newest link works', async () => {
    const { user } = await createUser();
    await forgot(user.email);
    const first = tokenFromMail(lastMailTo(user.email))!;
    await forgot(user.email);
    const second = tokenFromMail(lastMailTo(user.email))!;
    expect((await reset(first, 'Brand-new-pass-1')).status).toBe(400);
    expect((await reset(second, 'Brand-new-pass-1')).status).toBe(200);
  });
});

describe('reset password', () => {
  async function startReset() {
    const { user } = await createUser();
    await forgot(user.email);
    return { user, token: tokenFromMail(lastMailTo(user.email))! };
  }

  it('sets the new password: the old one stops working, the new one works', async () => {
    const { user, token } = await startReset();
    expect((await reset(token, 'Brand-new-pass-1')).status).toBe(200);
    const login = (password: string) =>
      api().post('/api/v1/auth/login').send({ email: user.email, password });
    expect((await login(TEST_PASSWORD)).status).toBe(401);
    expect((await login('Brand-new-pass-1')).status).toBe(200);
  });

  it('works only once', async () => {
    const { token } = await startReset();
    expect((await reset(token, 'Brand-new-pass-1')).status).toBe(200);
    expect((await reset(token, 'Another-pass-22')).status).toBe(400);
  });

  it('cancels every other unused link of the same user', async () => {
    const { user, token } = await startReset();
    // Normally only the newest link is open. Two requests at the same moment could leave a second one.
    await prisma.passwordReset.create({
      data: {
        userId: user.id,
        tokenHash: sha256('second-link-for-the-same-user'),
        expiresAt: new Date(Date.now() + 60_000),
      },
    });
    expect((await reset(token, 'Brand-new-pass-1')).status).toBe(200);
    expect((await reset('second-link-for-the-same-user', 'Another-pass-22')).status).toBe(400);
    expect(await prisma.passwordReset.count({ where: { usedAt: null } })).toBe(0);
  });

  it('refuses a made-up token, an expired token, and a weak new password', async () => {
    expect((await reset('x'.repeat(40), 'Brand-new-pass-1')).status).toBe(400);

    const { token } = await startReset();
    expect((await reset(token, 'password123')).status).toBe(400);
    await prisma.passwordReset.updateMany({ data: { expiresAt: new Date(Date.now() - 1000) } });
    expect((await reset(token, 'Brand-new-pass-1')).status).toBe(400);
  });

  it('logs the user out everywhere', async () => {
    const { user, token } = await startReset();
    const { accessToken } = await loginAs(user.email);
    await reset(token, 'Brand-new-pass-1');
    expect(
      (await api().get('/api/v1/auth/sessions').set('Authorization', bearer(accessToken))).status,
    ).toBe(401);
  });

  it('two requests at once: only one wins', async () => {
    const { token } = await startReset();
    const [a, b] = await Promise.all([
      reset(token, 'Brand-new-pass-1'),
      reset(token, 'Another-pass-22'),
    ]);
    expect([a.status, b.status].sort()).toEqual([200, 400]);
  });
});
