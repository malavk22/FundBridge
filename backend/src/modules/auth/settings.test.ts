import { beforeEach, describe, expect, it } from 'vitest';
import { prisma } from '../../lib/prisma.js';
import {
  api,
  bearer,
  createUser,
  loginAs,
  resetDatabase,
  TEST_PASSWORD,
} from '../../test/helpers.js';
import { lastMailTo, tokenFromMail } from '../../test/mailbox.js';

beforeEach(resetDatabase);

const NEW_PASSWORD = 'Another-horse-10';
const auth = (token: string) => ({ Authorization: bearer(token) });
const works = async (token: string) =>
  (await api().get('/api/v1/me').set(auth(token))).status === 200;

describe('POST /auth/change-password', () => {
  const change = (token: string, body: object) =>
    api().post('/api/v1/auth/change-password').set(auth(token)).send(body);

  it('changes it, keeps this device, signs out the others and logs it', async () => {
    const { user } = await createUser();
    const here = await loginAs(user.email);
    const other = await loginAs(user.email);
    const res = await change(here.accessToken, {
      currentPassword: TEST_PASSWORD,
      newPassword: NEW_PASSWORD,
    });
    expect(res.status).toBe(204);
    expect(await works(here.accessToken)).toBe(true);
    expect(await works(other.accessToken)).toBe(false);
    await expect(loginAs(user.email)).rejects.toThrow();
    await loginAs(user.email, NEW_PASSWORD);
    const event = await prisma.auditEvent.findFirstOrThrow({
      where: { action: 'AUTH_PASSWORD_CHANGED' },
    });
    expect(event.details).toEqual({ sessionsRevoked: 1 });
  });

  it('cancels a reset link that was not used yet', async () => {
    const { user } = await createUser();
    const other = (await createUser()).user;
    for (const { email } of [user, other]) {
      await api().post('/api/v1/auth/forgot-password').send({ email });
    }
    const { accessToken } = await loginAs(user.email);
    await change(accessToken, { currentPassword: TEST_PASSWORD, newPassword: NEW_PASSWORD });

    const reset = (email: string) =>
      api()
        .post('/api/v1/auth/reset-password')
        .send({ token: tokenFromMail(lastMailTo(email)), newPassword: 'Attacker-pass-1' });
    const res = await reset(user.email);
    expect([res.status, res.body.error.code]).toEqual([400, 'INVALID_TOKEN']);
    await loginAs(user.email, NEW_PASSWORD);
    expect((await reset(other.email)).status).toBe(200); // the link of another user still works
  });

  it('refuses a wrong current password, and locks after 5 of them', async () => {
    const { user } = await createUser();
    const { accessToken } = await loginAs(user.email);
    const wrong = { currentPassword: 'Wrong-password-1', newPassword: NEW_PASSWORD };
    for (let i = 0; i < 5; i += 1) {
      const res = await change(accessToken, wrong);
      expect([res.status, res.body.error.code]).toEqual([400, 'WRONG_PASSWORD']);
    }
    expect((await change(accessToken, wrong)).status).toBe(429);
  });

  it('refuses a weak new password and needs a login', async () => {
    const { user } = await createUser();
    const { accessToken } = await loginAs(user.email);
    const weak = { currentPassword: TEST_PASSWORD, newPassword: 'short' };
    expect((await change(accessToken, weak)).status).toBe(400);
    expect((await api().post('/api/v1/auth/change-password').send(weak)).status).toBe(401);
  });
});

describe('signing out other devices', () => {
  it('DELETE /auth/sessions/:id ends only that device', async () => {
    const { user } = await createUser();
    const here = await loginAs(user.email);
    const phone = await loginAs(user.email);
    const tablet = await loginAs(user.email);
    const list = await api().get('/api/v1/auth/sessions').set(auth(phone.accessToken));
    const phoneId = list.body.data.find((row: { current: boolean }) => row.current).id;

    const res = await api().delete(`/api/v1/auth/sessions/${phoneId}`).set(auth(here.accessToken));
    expect(res.status).toBe(204);
    expect(await works(phone.accessToken)).toBe(false);
    expect(await works(here.accessToken)).toBe(true);
    expect(await works(tablet.accessToken)).toBe(true);
  });

  it('cannot end the session of another user', async () => {
    const mine = await loginAs((await createUser()).user.email);
    const theirs = await loginAs((await createUser()).user.email);
    const list = await api().get('/api/v1/auth/sessions').set(auth(theirs.accessToken));
    const url = `/api/v1/auth/sessions/${list.body.data[0].id}`;
    expect((await api().delete(url).set(auth(mine.accessToken))).status).toBe(404);
    expect((await api().delete(url)).status).toBe(401);
    expect(await works(theirs.accessToken)).toBe(true);
  });

  it('POST /auth/logout-others keeps this device and other users', async () => {
    const { user } = await createUser();
    const here = await loginAs(user.email);
    const other = await loginAs(user.email);
    const stranger = await loginAs((await createUser()).user.email);
    const res = await api().post('/api/v1/auth/logout-others').set(auth(here.accessToken));
    expect(res.status).toBe(204);
    expect(await works(here.accessToken)).toBe(true);
    expect(await works(other.accessToken)).toBe(false);
    expect(await works(stranger.accessToken)).toBe(true);
    expect((await api().post('/api/v1/auth/logout-others')).status).toBe(401);
  });
});

describe('PATCH /me', () => {
  it('changes the name only', async () => {
    const { user } = await createUser();
    const { accessToken } = await loginAs(user.email);
    const patch = (body: object) => api().patch('/api/v1/me').set(auth(accessToken)).send(body);
    const res = await patch({ fullName: '  Asha Patel ' });
    expect(res.status).toBe(200);
    expect(res.body.data.fullName).toBe('Asha Patel');
    expect((await patch({ fullName: 'A' })).status).toBe(400);
    expect((await patch({ fullName: 'Asha Patel', role: 'ADMIN' })).status).toBe(400);
    expect((await api().patch('/api/v1/me').send({ fullName: 'Asha' })).status).toBe(401);
  });
});
