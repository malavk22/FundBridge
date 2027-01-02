import { beforeEach, describe, expect, it } from 'vitest';
import { addMember, api, bearer, createOrg, loginAs, resetDatabase } from '../../test/helpers.js';
import { inviteTokenFromMail, lastMailTo } from '../../test/mailbox.js';

beforeEach(resetDatabase);

const tokenFor = async (email: string) => bearer((await loginAs(email)).accessToken);

describe('the open invites of an organisation', () => {
  it('the owner lists them and cancels one: its link stops working', async () => {
    const { org, owner } = await createOrg();
    const Authorization = await tokenFor(owner.email);
    const url = `/api/v1/orgs/${org.id}/invites`;
    await api()
      .post(url)
      .set({ Authorization })
      .send({ email: 'new@example.com', permission: 'EDITOR' });
    const token = inviteTokenFromMail(lastMailTo('new@example.com'));

    const list = await api().get(url).set({ Authorization });
    expect(list.body.data).toHaveLength(1);
    expect(Object.keys(list.body.data[0]).sort()).toEqual([
      'email',
      'expiresAt',
      'id',
      'permission',
    ]);

    const invite = `${url}/${list.body.data[0].id}`;
    expect((await api().delete(invite).set({ Authorization })).status).toBe(204);
    expect((await api().get(url).set({ Authorization })).body.data).toEqual([]);
    expect((await api().get(`/api/v1/invites/${token}/preview`)).status).toBe(404);
    expect((await api().delete(invite).set({ Authorization })).status).toBe(404);
  });

  it('is closed to editors, other organisations and visitors', async () => {
    const { org } = await createOrg();
    const editor = await addMember(org.id, 'STARTUP', 'EDITOR');
    const stranger = await createOrg();
    const url = `/api/v1/orgs/${org.id}/invites`;
    for (const email of [editor.user.email, stranger.owner.email]) {
      const Authorization = await tokenFor(email);
      expect((await api().get(url).set({ Authorization })).status).toBe(403);
      expect((await api().delete(`${url}/${org.id}`).set({ Authorization })).status).toBe(403);
    }
    expect((await api().get(url)).status).toBe(401);
  });

  it('an owner cannot cancel an invite of another organisation', async () => {
    const first = await createOrg();
    const second = await createOrg();
    const Authorization = await tokenFor(first.owner.email);
    const invite = await api()
      .post(`/api/v1/orgs/${first.org.id}/invites`)
      .set({ Authorization })
      .send({ email: 'new@example.com', permission: 'VIEWER' });
    const res = await api()
      .delete(`/api/v1/orgs/${second.org.id}/invites/${invite.body.data.id}`)
      .set('Authorization', await tokenFor(second.owner.email));
    expect(res.status).toBe(404);
  });
});
