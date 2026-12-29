import { beforeEach, describe, expect, it } from 'vitest';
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

beforeEach(resetDatabase);

async function tokenFor(email: string) {
  return bearer((await loginAs(email)).accessToken);
}

describe('POST /orgs', () => {
  it('creates a startup org for a founder, who becomes its OWNER', async () => {
    const { user } = await createUser({ role: 'FOUNDER_OWNER' });
    const res = await api()
      .post('/api/v1/orgs')
      .set('Authorization', await tokenFor(user.email))
      .send({ name: 'Krishi Grid Labs', city: 'Pune' });

    expect(res.status).toBe(201);
    expect(res.body.data).toMatchObject({
      kind: 'STARTUP',
      name: 'Krishi Grid Labs',
      slug: 'krishi-grid-labs',
    });
    const member = await prisma.orgMember.findUniqueOrThrow({ where: { userId: user.id } });
    expect(member.permission).toBe('OWNER');
    expect(await prisma.auditEvent.count({ where: { action: 'ORG_CREATED' } })).toBe(1);
  });

  it('takes the kind from the role, not from the request', async () => {
    const { user } = await createUser({ role: 'INVESTOR_OWNER' });
    const res = await api()
      .post('/api/v1/orgs')
      .set('Authorization', await tokenFor(user.email))
      .send({ name: 'Blue Oak Capital' });
    expect(res.body.data.kind).toBe('INVESTOR');

    const other = await createUser({ role: 'FOUNDER_OWNER' });
    const bad = await api()
      .post('/api/v1/orgs')
      .set('Authorization', await tokenFor(other.user.email))
      .send({ name: 'Sneaky', kind: 'INVESTOR' });
    expect(bad.status).toBe(400);
  });

  it('adds a suffix to the slug when the name is taken', async () => {
    const make = async () => {
      const { user } = await createUser({ role: 'FOUNDER_OWNER' });
      return api()
        .post('/api/v1/orgs')
        .set('Authorization', await tokenFor(user.email))
        .send({ name: 'Same Name' });
    };
    const first = await make();
    const second = await make();
    expect(first.body.data.slug).toBe('same-name');
    expect(second.body.data.slug).toMatch(/^same-name-[0-9a-f]{4}$/);
  });

  it('returns 409 for a user who is already in an org', async () => {
    const { owner } = await createOrg();
    const res = await api()
      .post('/api/v1/orgs')
      .set('Authorization', await tokenFor(owner.email))
      .send({ name: 'Second Org' });
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('ALREADY_IN_ORG');
  });

  it('lets an admin not create one, and needs a login', async () => {
    const { user } = await createUser({ role: 'ADMIN' });
    const { createSession } = await import('../auth/session.service.js');
    const { accessToken } = await createSession(user, { ip: null, userAgent: null });
    const res = await api()
      .post('/api/v1/orgs')
      .set('Authorization', bearer(accessToken))
      .send({ name: 'Admin Org' });
    expect(res.status).toBe(403);
    expect((await api().post('/api/v1/orgs').send({ name: 'No Login' })).status).toBe(401);
  });

  it('works for a founder who was removed from a team (role FOUNDER_MEMBER, no org)', async () => {
    const { user } = await createUser({ role: 'FOUNDER_MEMBER' });
    const res = await api()
      .post('/api/v1/orgs')
      .set('Authorization', await tokenFor(user.email))
      .send({ name: 'My Own Startup' });
    expect(res.status).toBe(201);
    expect((await prisma.user.findUniqueOrThrow({ where: { id: user.id } })).role).toBe(
      'FOUNDER_OWNER',
    );
  });

  it('turns an INVESTOR_ANALYST without an org into an INVESTOR_OWNER', async () => {
    const { user } = await createUser({ role: 'INVESTOR_ANALYST' });
    const res = await api()
      .post('/api/v1/orgs')
      .set('Authorization', await tokenFor(user.email))
      .send({ name: 'Analyst Fund' });
    expect(res.body.data.kind).toBe('INVESTOR');
    expect((await prisma.user.findUniqueOrThrow({ where: { id: user.id } })).role).toBe(
      'INVESTOR_OWNER',
    );
  });
});

describe('GET and PATCH /orgs/:id', () => {
  it('shows only public fields to any logged-in user', async () => {
    const { org } = await createOrg();
    const { user } = await createUser({ role: 'INVESTOR_OWNER' });
    const res = await api()
      .get(`/api/v1/orgs/${org.id}`)
      .set('Authorization', await tokenFor(user.email));
    expect(res.status).toBe(200);
    expect(Object.keys(res.body.data).sort()).toEqual(
      ['city', 'country', 'id', 'kind', 'logoKey', 'name', 'slug', 'state', 'website'].sort(),
    );
  });

  it('returns 404 for an unknown or malformed id', async () => {
    const { user } = await createUser();
    const auth = await tokenFor(user.email);
    expect((await api().get('/api/v1/orgs/not-a-uuid').set('Authorization', auth)).status).toBe(
      404,
    );
    expect(
      (
        await api()
          .get('/api/v1/orgs/3f2b8e0a-7c1d-4e5f-9a6b-1c2d3e4f5a6b')
          .set('Authorization', auth)
      ).status,
    ).toBe(404);
  });

  it('EDITOR and OWNER can edit, VIEWER cannot', async () => {
    const { org, owner } = await createOrg();
    const editor = await addMember(org.id, 'STARTUP', 'EDITOR');
    const viewer = await addMember(org.id, 'STARTUP', 'VIEWER');
    const patch = async (email: string) =>
      api()
        .patch(`/api/v1/orgs/${org.id}`)
        .set('Authorization', await tokenFor(email))
        .send({ city: 'Surat' });

    expect((await patch(viewer.user.email)).status).toBe(403);
    expect((await patch(editor.user.email)).status).toBe(200);
    expect((await patch(owner.email)).status).toBe(200);
    expect((await prisma.organisation.findUniqueOrThrow({ where: { id: org.id } })).city).toBe(
      'Surat',
    );
  });

  it('does not let someone from another org edit, and does not allow a new slug or kind', async () => {
    const { org } = await createOrg();
    const stranger = await createOrg();
    const auth = await tokenFor(stranger.owner.email);
    expect(
      (await api().patch(`/api/v1/orgs/${org.id}`).set('Authorization', auth).send({ city: 'X' }))
        .status,
    ).toBe(403);

    const own = await api()
      .patch(`/api/v1/orgs/${stranger.org.id}`)
      .set('Authorization', auth)
      .send({ slug: 'taken' });
    expect(own.status).toBe(400);
    expect(
      (await api().patch(`/api/v1/orgs/${stranger.org.id}`).set('Authorization', auth).send({}))
        .status,
    ).toBe(400);
  });
});

describe('GET /me', () => {
  it('shows the org and permission, or nulls when there is no org', async () => {
    const { org, owner } = await createOrg();
    const viewer = await addMember(org.id, 'STARTUP', 'VIEWER');
    const alone = await createUser();

    const ownerMe = await api()
      .get('/api/v1/me')
      .set('Authorization', await tokenFor(owner.email));
    expect(ownerMe.body.data).toMatchObject({
      role: 'FOUNDER_OWNER',
      permission: 'OWNER',
      org: { id: org.id, kind: 'STARTUP' },
    });
    const viewerMe = await api()
      .get('/api/v1/me')
      .set('Authorization', await tokenFor(viewer.user.email));
    expect(viewerMe.body.data).toMatchObject({ role: 'FOUNDER_MEMBER', permission: 'VIEWER' });
    const aloneMe = await api()
      .get('/api/v1/me')
      .set('Authorization', await tokenFor(alone.user.email));
    expect(aloneMe.body.data).toMatchObject({ org: null, permission: null });
    expect(JSON.stringify(aloneMe.body)).not.toContain('passwordHash');
  });

  it('needs a login', async () => {
    expect((await api().get('/api/v1/me')).status).toBe(401);
  });
});
