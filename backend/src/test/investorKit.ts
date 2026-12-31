import { addMember, api, createOrg } from './helpers.js';
import { tokenFor } from './startupKit.js';

// Shared by the tests of the investor profile and its portfolio.
// An investor org with an owner, an editor and a viewer, a second investor org that is not theirs,
// and a founder from a startup (investor profiles are open to every logged-in user).
export async function setupInvestor() {
  const { org, owner } = await createOrg('INVESTOR');
  const editor = (await addMember(org.id, 'INVESTOR', 'EDITOR')).user;
  const viewer = (await addMember(org.id, 'INVESTOR', 'VIEWER')).user;
  const other = await createOrg('INVESTOR');
  const startup = await createOrg('STARTUP');
  return {
    org,
    owner: await tokenFor(owner.email),
    editor: await tokenFor(editor.email),
    viewer: await tokenFor(viewer.email),
    stranger: await tokenFor(other.owner.email),
    strangerOrg: other.org,
    founder: await tokenFor(startup.owner.email),
    startupOrg: startup.org,
  };
}

export const putInvestor = (orgId: string, path: string, auth: string, body: object) =>
  api().put(`/api/v1/investors/${orgId}${path}`).set('Authorization', auth).send(body);
