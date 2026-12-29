import { beforeEach, describe, expect, it } from 'vitest';
import { prisma } from '../../lib/prisma.js';
import { addMember, api, bearer, createOrg, loginAs, resetDatabase } from '../../test/helpers.js';

beforeEach(resetDatabase);

async function tokenFor(email: string) {
  return bearer((await loginAs(email)).accessToken);
}

describe('GET /orgs/:id/members', () => {
  it('lists the team for every permission, on both sides', async () => {
    for (const kind of ['STARTUP', 'INVESTOR'] as const) {
      const { org, owner } = await createOrg(kind);
      const viewer = await addMember(org.id, kind, 'VIEWER');

      const res = await api()
        .get(`/api/v1/orgs/${org.id}/members`)
        .set('Authorization', await tokenFor(viewer.user.email));
      expect(res.status).toBe(200);
      expect(res.body.data.map((m: { email: string }) => m.email)).toEqual([
        owner.email,
        viewer.user.email,
      ]);
      expect(JSON.stringify(res.body)).not.toContain('passwordHash');
    }
  });

  it('is closed to other organisations', async () => {
    const { org } = await createOrg();
    const stranger = await createOrg();
    const res = await api()
      .get(`/api/v1/orgs/${org.id}/members`)
      .set('Authorization', await tokenFor(stranger.owner.email));
    expect(res.status).toBe(403);
  });
});

describe('PATCH /orgs/:id/members/:memberId', () => {
  it('lets the OWNER change a permission and logs it', async () => {
    const { org, owner } = await createOrg();
    const { member } = await addMember(org.id, 'STARTUP', 'VIEWER');
    const res = await api()
      .patch(`/api/v1/orgs/${org.id}/members/${member.id}`)
      .set('Authorization', await tokenFor(owner.email))
      .send({ permission: 'EDITOR', title: 'CFO' });
    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({ permission: 'EDITOR', title: 'CFO' });

    const event = await prisma.auditEvent.findFirstOrThrow({
      where: { action: 'ORG_PERMISSION_CHANGED' },
    });
    expect(event.details).toMatchObject({ from: 'VIEWER', to: 'EDITOR' });
  });

  it('is for OWNER only', async () => {
    const { org } = await createOrg();
    const editor = await addMember(org.id, 'STARTUP', 'EDITOR');
    const viewer = await addMember(org.id, 'STARTUP', 'VIEWER');
    const res = await api()
      .patch(`/api/v1/orgs/${org.id}/members/${viewer.member.id}`)
      .set('Authorization', await tokenFor(editor.user.email))
      .send({ permission: 'OWNER' });
    expect(res.status).toBe(403);
    expect(
      (await prisma.orgMember.findUniqueOrThrow({ where: { id: viewer.member.id } })).permission,
    ).toBe('VIEWER');
  });

  it('cannot demote the last owner, but can when there is a second one', async () => {
    const { org, owner } = await createOrg();
    const ownerMember = await prisma.orgMember.findUniqueOrThrow({ where: { userId: owner.id } });
    const patch = async (permission: string) =>
      api()
        .patch(`/api/v1/orgs/${org.id}/members/${ownerMember.id}`)
        .set('Authorization', await tokenFor(owner.email))
        .send({ permission });

    const blocked = await patch('VIEWER');
    expect(blocked.status).toBe(409);
    expect(blocked.body.error.code).toBe('LAST_OWNER');

    await addMember(org.id, 'STARTUP', 'OWNER');
    expect((await patch('EDITOR')).status).toBe(200);
  });

  it('returns 404 for a member of another organisation', async () => {
    const { org, owner } = await createOrg();
    const other = await createOrg();
    const otherMember = await prisma.orgMember.findUniqueOrThrow({
      where: { userId: other.owner.id },
    });
    const res = await api()
      .patch(`/api/v1/orgs/${org.id}/members/${otherMember.id}`)
      .set('Authorization', await tokenFor(owner.email))
      .send({ permission: 'VIEWER' });
    expect(res.status).toBe(404);
  });
});

describe('DELETE /orgs/:id/members/:memberId', () => {
  it('removes a member, who keeps the account but loses the org', async () => {
    const { org, owner } = await createOrg();
    const { user, member } = await addMember(org.id, 'STARTUP', 'EDITOR');
    const userToken = await tokenFor(user.email);

    const res = await api()
      .delete(`/api/v1/orgs/${org.id}/members/${member.id}`)
      .set('Authorization', await tokenFor(owner.email));
    expect(res.status).toBe(204);
    expect(await prisma.orgMember.count({ where: { userId: user.id } })).toBe(0);
    expect(await prisma.auditEvent.count({ where: { action: 'ORG_MEMBER_REMOVED' } })).toBe(1);

    // the removed member's token stops giving access to the org at once
    const edit = await api()
      .patch(`/api/v1/orgs/${org.id}`)
      .set('Authorization', userToken)
      .send({ city: 'X' });
    expect(edit.status).toBe(403);
  });

  it('cannot remove the last owner, and is for OWNER only', async () => {
    const { org, owner } = await createOrg();
    const ownerMember = await prisma.orgMember.findUniqueOrThrow({ where: { userId: owner.id } });
    const blocked = await api()
      .delete(`/api/v1/orgs/${org.id}/members/${ownerMember.id}`)
      .set('Authorization', await tokenFor(owner.email));
    expect(blocked.body.error.code).toBe('LAST_OWNER');

    const editor = await addMember(org.id, 'STARTUP', 'EDITOR');
    const res = await api()
      .delete(`/api/v1/orgs/${org.id}/members/${ownerMember.id}`)
      .set('Authorization', await tokenFor(editor.user.email));
    expect(res.status).toBe(403);
  });
});
