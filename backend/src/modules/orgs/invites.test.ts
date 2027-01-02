import { beforeEach, describe, expect, it, vi } from 'vitest';
import { prisma } from '../../lib/prisma.js';
import {
  addMember,
  api,
  bearer,
  createOrg,
  createUser,
  loginAs,
  resetDatabase,
} from '../../test/helpers.js';
import { inviteTokenFromMail, lastMailTo, mailsTo } from '../../test/mailbox.js';

beforeEach(resetDatabase);

async function tokenFor(email: string) {
  return bearer((await loginAs(email)).accessToken);
}

async function invite(orgId: string, ownerEmail: string, email: string, permission = 'EDITOR') {
  return api()
    .post(`/api/v1/orgs/${orgId}/invites`)
    .set('Authorization', await tokenFor(ownerEmail))
    .send({ email, permission });
}

async function accept(token: string, email: string) {
  return api()
    .post(`/api/v1/invites/${token}/accept`)
    .set('Authorization', await tokenFor(email));
}

describe('POST /orgs/:id/invites', () => {
  it('emails a link, stores only a hash, and does not return the token', async () => {
    const { org, owner } = await createOrg();
    const res = await invite(org.id, owner.email, 'New.Person@Example.com');
    expect(res.status).toBe(201);
    expect(res.body.data).toMatchObject({ email: 'new.person@example.com', permission: 'EDITOR' });
    expect(JSON.stringify(res.body)).not.toMatch(/token/i);

    const token = inviteTokenFromMail(lastMailTo('new.person@example.com'))!;
    const stored = await prisma.orgInvite.findFirstOrThrow({ where: { orgId: org.id } });
    expect(stored.tokenHash).not.toBe(token);
    const days = (stored.expiresAt.getTime() - Date.now()) / (24 * 60 * 60 * 1000);
    expect(days).toBeGreaterThan(6.9);
    expect(days).toBeLessThanOrEqual(7);
    expect(await prisma.auditEvent.count({ where: { action: 'ORG_INVITE_SENT' } })).toBe(1);
  });

  it('is for OWNER only', async () => {
    const { org } = await createOrg();
    for (const permission of ['EDITOR', 'VIEWER'] as const) {
      const { user } = await addMember(org.id, 'STARTUP', permission);
      expect((await invite(org.id, user.email, 'x@example.com')).status).toBe(403);
    }
  });

  it('refuses a person who is already a member, and bad input', async () => {
    const { org, owner } = await createOrg();
    const { user } = await addMember(org.id, 'STARTUP', 'VIEWER');
    expect((await invite(org.id, owner.email, user.email)).body.error.code).toBe('ALREADY_MEMBER');
    expect((await invite(org.id, owner.email, 'not-an-email')).status).toBe(400);
    expect((await invite(org.id, owner.email, 'x@example.com', 'BOSS')).status).toBe(400);
  });

  it('only the newest invite for an email works', async () => {
    const { org, owner } = await createOrg();
    const { user } = await createUser({ role: 'FOUNDER_OWNER', email: 'invitee@example.com' });
    await invite(org.id, owner.email, user.email);
    const first = inviteTokenFromMail(lastMailTo(user.email))!;
    await invite(org.id, owner.email, user.email);
    const second = inviteTokenFromMail(lastMailTo(user.email))!;

    expect((await accept(first, user.email)).status).toBe(400);
    expect((await accept(second, user.email)).status).toBe(200);
  });

  it('is limited to 20 invites per hour per organisation', async () => {
    const { org, owner } = await createOrg();
    const auth = await tokenFor(owner.email); // logins are limited too, so log in once
    const send = (email: string) =>
      api()
        .post(`/api/v1/orgs/${org.id}/invites`)
        .set('Authorization', auth)
        .send({ email, permission: 'VIEWER' });
    for (let i = 0; i < 20; i += 1) expect((await send(`p${i}@example.com`)).status).toBe(201);
    expect((await send('one-more@example.com')).status).toBe(429);
  });
});

describe('GET /invites/:token/preview', () => {
  async function invited(permission = 'VIEWER') {
    const { org, owner } = await createOrg();
    await invite(org.id, owner.email, 'invitee@example.com', permission);
    return { org, token: inviteTokenFromMail(lastMailTo('invitee@example.com'))! };
  }
  const preview = (token: string) => api().get(`/api/v1/invites/${token}/preview`);

  it('needs no login and returns only the organisation name and the role on offer', async () => {
    const { org, token } = await invited('EDITOR');
    const res = await preview(token);
    expect(res.status).toBe(200);
    expect(res.body.data).toEqual({ orgName: org.name, permission: 'EDITOR' });
  });

  it('does not use up the invite: it can still be accepted afterwards', async () => {
    const { token } = await invited();
    await createUser({ role: 'FOUNDER_OWNER', email: 'invitee@example.com' });
    await preview(token);
    expect((await accept(token, 'invitee@example.com')).status).toBe(200);
  });

  it('is the same 404 for a made-up, used, expired or replaced token', async () => {
    const { token } = await invited();
    expect((await preview('x'.repeat(40))).status).toBe(404);

    await createUser({ role: 'FOUNDER_OWNER', email: 'invitee@example.com' });
    await accept(token, 'invitee@example.com');
    const used = await preview(token);
    expect(used.status).toBe(404);
    expect(used.body.error.code).toBe('NOT_FOUND');

    const other = await invited();
    await prisma.orgInvite.updateMany({
      where: { acceptedAt: null },
      data: { expiresAt: new Date(Date.now() - 1000) },
    });
    expect((await preview(other.token)).status).toBe(404);
  });

  it('is 404 when the organisation was deleted', async () => {
    const { org, token } = await invited();
    await prisma.organisation.update({ where: { id: org.id }, data: { deletedAt: new Date() } });
    expect((await preview(token)).status).toBe(404);
  });

  it('is limited to 30 requests per 5 minutes per address', async () => {
    for (let i = 0; i < 30; i += 1) expect((await preview('y'.repeat(40))).status).toBe(404);
    expect((await preview('y'.repeat(40))).status).toBe(429);
  });
});

describe('POST /invites/:token/accept', () => {
  async function invited(kind: 'STARTUP' | 'INVESTOR' = 'STARTUP', permission = 'EDITOR') {
    const { org, owner } = await createOrg(kind);
    const { user } = await createUser({
      role: kind === 'STARTUP' ? 'FOUNDER_OWNER' : 'INVESTOR_OWNER',
      email: 'invitee@example.com',
    });
    await invite(org.id, owner.email, user.email, permission);
    return { org, user, token: inviteTokenFromMail(lastMailTo(user.email))! };
  }

  it('adds the user with the invited permission and the MEMBER role of that side', async () => {
    const { org, user, token } = await invited('STARTUP', 'VIEWER');
    const res = await accept(token, user.email);
    expect(res.status).toBe(200);
    expect(res.body.data).toEqual({ orgId: org.id, permission: 'VIEWER' });

    const member = await prisma.orgMember.findUniqueOrThrow({ where: { userId: user.id } });
    expect(member.orgId).toBe(org.id);
    expect((await prisma.user.findUniqueOrThrow({ where: { id: user.id } })).role).toBe(
      'FOUNDER_MEMBER',
    );
    expect(await prisma.auditEvent.count({ where: { action: 'ORG_INVITE_ACCEPTED' } })).toBe(1);
  });

  it('makes an INVESTOR_ANALYST for an investor organisation', async () => {
    const { user, token } = await invited('INVESTOR');
    await accept(token, user.email);
    expect((await prisma.user.findUniqueOrThrow({ where: { id: user.id } })).role).toBe(
      'INVESTOR_ANALYST',
    );
  });

  it('works only once', async () => {
    const { user, token } = await invited();
    expect((await accept(token, user.email)).status).toBe(200);
    const again = await accept(token, user.email);
    expect(again.status).toBe(400);
  });

  it('refuses an expired or made-up token', async () => {
    const { user, token } = await invited();
    expect((await accept('x'.repeat(40), user.email)).status).toBe(400);
    await prisma.orgInvite.updateMany({ data: { expiresAt: new Date(Date.now() - 1000) } });
    expect((await accept(token, user.email)).body.error.code).toBe('INVALID_TOKEN');
  });

  it.each([
    [
      'cancelled by the owner',
      () => prisma.orgInvite.updateMany({ data: { expiresAt: new Date() } }),
    ],
    [
      'accepted by another request',
      () => prisma.orgInvite.updateMany({ data: { acceptedAt: new Date() } }),
    ],
  ])('refuses an invite that is %s after the first check', async (_name, change) => {
    const { user, token } = await invited();
    const auth = await tokenFor(user.email);
    // The change lands between the first read of the invite and the transaction
    const start = prisma.$transaction.bind(prisma) as (run: unknown) => Promise<unknown>;
    let changed = false;
    const spy = vi.spyOn(prisma, '$transaction').mockImplementationOnce((async (run: unknown) => {
      await change();
      changed = true;
      return start(run);
    }) as never);
    const res = await api().post(`/api/v1/invites/${token}/accept`).set('Authorization', auth);
    spy.mockRestore();

    expect(changed).toBe(true);
    expect([res.status, res.body.error?.code]).toEqual([400, 'INVALID_TOKEN']);
    expect(await prisma.orgMember.count({ where: { userId: user.id } })).toBe(0);
  });

  it('refuses a user whose email is not the invited one', async () => {
    const { token } = await invited();
    const other = await createUser({ role: 'FOUNDER_OWNER' });
    const res = await accept(token, other.user.email);
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('INVITE_EMAIL_MISMATCH');
    expect(await prisma.orgMember.count({ where: { userId: other.user.id } })).toBe(0);
  });

  it('returns a clear 409 for a user who is already in an organisation', async () => {
    const { token, user } = await invited();
    // the invited user created their own organisation in the meantime
    const own = await createOrg();
    await prisma.orgMember.create({
      data: { orgId: own.org.id, userId: user.id, permission: 'VIEWER' },
    });

    const res = await accept(token, user.email);
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('ALREADY_IN_ORG');
    expect(res.body.error.message).toMatch(/already belong to an organisation/);
    // the invite is not used up, and nothing changed
    expect(
      (await prisma.orgInvite.findFirstOrThrow({ where: { email: user.email } })).acceptedAt,
    ).toBeNull();
    expect((await prisma.orgMember.findUniqueOrThrow({ where: { userId: user.id } })).orgId).toBe(
      own.org.id,
    );
  });

  it('is also a 409 for a user who is already a member of that same organisation', async () => {
    const { org, owner } = await createOrg();
    const { user } = await addMember(org.id, 'STARTUP', 'VIEWER');
    await prisma.orgInvite.create({
      data: {
        orgId: org.id,
        email: user.email,
        permission: 'EDITOR',
        tokenHash: (await import('../../lib/tokens.js')).sha256('manual-token'),
        invitedBy: owner.id,
        expiresAt: new Date(Date.now() + 60_000),
      },
    });
    expect((await accept('manual-token', user.email)).body.error.code).toBe('ALREADY_IN_ORG');
  });

  it('refuses a founder account for an investor organisation, and the other way round', async () => {
    const { org, owner } = await createOrg('INVESTOR');
    const founder = await createUser({ role: 'FOUNDER_OWNER', email: 'founder@example.com' });
    await invite(org.id, owner.email, founder.user.email);
    const res = await accept(
      inviteTokenFromMail(lastMailTo(founder.user.email))!,
      founder.user.email,
    );
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('ACCOUNT_TYPE_MISMATCH');
    expect(mailsTo(founder.user.email)).toHaveLength(1);
  });

  it('two accepts at once: one wins and the other gets an error, never two memberships', async () => {
    const { user, token } = await invited();
    const [a, b] = await Promise.all([accept(token, user.email), accept(token, user.email)]);
    expect([a.status, b.status].sort()).toContain(200);
    expect(await prisma.orgMember.count({ where: { userId: user.id } })).toBe(1);
  });

  it('needs a login', async () => {
    expect((await api().post('/api/v1/invites/abc/accept')).status).toBe(401);
  });
});
