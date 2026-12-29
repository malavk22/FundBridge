import { beforeEach, describe, expect, it } from 'vitest';
import { prisma } from '../../lib/prisma.js';
import { api, resetDatabase } from '../../test/helpers.js';
import { codeFromMail, lastMailTo, mailsTo } from '../../test/mailbox.js';

const body = {
  email: 'Founder@Example.com',
  password: 'Correct-horse-9',
  fullName: 'Asha Rao',
  accountType: 'FOUNDER',
  acceptedTerms: true,
};

beforeEach(resetDatabase);

describe('POST /auth/register', () => {
  it('creates the user, stores the consent and emails a code', async () => {
    const res = await api().post('/api/v1/auth/register').send(body);
    expect(res.status).toBe(201);

    const user = await prisma.user.findUniqueOrThrow({ where: { email: 'founder@example.com' } });
    expect(user.role).toBe('FOUNDER_OWNER');
    expect(user.emailVerifiedAt).toBeNull();
    expect(user.passwordHash).toMatch(/^\$argon2id\$/);
    expect(user.termsAcceptedAt).toBeInstanceOf(Date);
    expect(user.termsVersion).toBe('2026-12-29');
    expect(codeFromMail(lastMailTo('founder@example.com'))).toMatch(/^\d{6}$/);
  });

  it('makes an investor account for accountType INVESTOR', async () => {
    await api()
      .post('/api/v1/auth/register')
      .send({ ...body, accountType: 'INVESTOR' });
    const user = await prisma.user.findUniqueOrThrow({ where: { email: 'founder@example.com' } });
    expect(user.role).toBe('INVESTOR_OWNER');
  });

  it('refuses when the terms are not accepted', async () => {
    const res = await api()
      .post('/api/v1/auth/register')
      .send({ ...body, acceptedTerms: false });
    expect(res.status).toBe(400);
    expect(await prisma.user.count()).toBe(0);
  });

  it('refuses a weak password, a role the user picked, and unknown keys', async () => {
    for (const bad of [
      { password: 'short' },
      { password: 'password123' },
      { accountType: 'ADMIN' },
      { role: 'ADMIN' },
    ]) {
      const res = await api()
        .post('/api/v1/auth/register')
        .send({ ...body, ...bad });
      expect(res.status).toBe(400);
    }
  });

  it('returns 409 for an email that is already used', async () => {
    await api().post('/api/v1/auth/register').send(body);
    const res = await api().post('/api/v1/auth/register').send(body);
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('EMAIL_TAKEN');
  });

  it('writes an audit event', async () => {
    await api().post('/api/v1/auth/register').send(body);
    const events = await prisma.auditEvent.findMany({ where: { action: 'AUTH_REGISTER' } });
    expect(events).toHaveLength(1);
    expect(events[0].hash).toMatch(/^[0-9a-f]{64}$/);
  });
});

describe('POST /auth/verify-email', () => {
  async function registered() {
    await api().post('/api/v1/auth/register').send(body);
    return codeFromMail(lastMailTo('founder@example.com'))!;
  }
  const verify = (code: string) =>
    api().post('/api/v1/auth/verify-email').send({ email: 'founder@example.com', code });

  it('verifies with the right code, once', async () => {
    const code = await registered();
    expect((await verify(code)).status).toBe(200);
    const user = await prisma.user.findUniqueOrThrow({ where: { email: 'founder@example.com' } });
    expect(user.emailVerifiedAt).not.toBeNull();
    expect((await verify(code)).status).toBe(400);
  });

  it('refuses a wrong code', async () => {
    await registered();
    expect((await verify('000000')).body.error.code).toBe('INVALID_CODE');
  });

  it('stops after 5 wrong tries, even with the right code', async () => {
    const code = await registered();
    const wrong = code === '111111' ? '222222' : '111111';
    for (let i = 0; i < 5; i += 1) await verify(wrong);
    expect((await verify(code)).status).toBe(400);
  });

  it('refuses an expired code', async () => {
    const code = await registered();
    await prisma.otpCode.updateMany({ data: { expiresAt: new Date(Date.now() - 1000) } });
    expect((await verify(code)).status).toBe(400);
  });
});

describe('POST /auth/resend-otp', () => {
  it('sends a new code that replaces the old one', async () => {
    await api().post('/api/v1/auth/register').send(body);
    const oldCode = codeFromMail(lastMailTo('founder@example.com'))!;
    const res = await api().post('/api/v1/auth/resend-otp').send({ email: 'founder@example.com' });
    expect(res.status).toBe(200);
    expect(mailsTo('founder@example.com')).toHaveLength(2);

    const newCode = codeFromMail(lastMailTo('founder@example.com'))!;
    const verifyOld = await api()
      .post('/api/v1/auth/verify-email')
      .send({ email: 'founder@example.com', code: oldCode });
    // Only fails if the two codes differ (1 in a million they match)
    if (oldCode !== newCode) expect(verifyOld.status).toBe(400);
  });

  it('allows one request per minute', async () => {
    await api().post('/api/v1/auth/register').send(body);
    const send = () => api().post('/api/v1/auth/resend-otp').send({ email: 'founder@example.com' });
    expect((await send()).status).toBe(200);
    const second = await send();
    expect(second.status).toBe(429);
    expect(second.headers['retry-after']).toBeDefined();
  });

  it('answers the same for an unknown email and sends nothing', async () => {
    const res = await api().post('/api/v1/auth/resend-otp').send({ email: 'nobody@example.com' });
    expect(res.status).toBe(200);
    expect(mailsTo('nobody@example.com')).toHaveLength(0);
  });
});
