import { prisma } from '../lib/prisma.js';
import { addMember, api, bearer, createOrg, loginAs } from './helpers.js';

// Shared by the tests of the startup profile and its lists.

// Empties the lookup tables and adds a few rows. Returns the ids the basics body needs.
export async function seedStartupLookups() {
  await prisma.sector.deleteMany({ where: { parentId: { not: null } } });
  await prisma.sector.deleteMany();
  await prisma.location.deleteMany();
  await prisma.stage.deleteMany();
  const sector = await prisma.sector.create({ data: { name: 'Fintech' } });
  const stage = await prisma.stage.create({ data: { code: 'MVP', label: 'MVP', sortOrder: 1 } });
  const location = await prisma.location.create({ data: { state: 'Maharashtra', city: 'Pune' } });
  return { sectorId: sector.id, stageId: stage.id, locationId: location.id };
}

export async function tokenFor(email: string) {
  return bearer((await loginAs(email)).accessToken);
}

// A startup with an owner, an editor and a viewer, and a second startup that is not theirs
export async function setupStartup() {
  const { org, owner } = await createOrg('STARTUP');
  const editor = (await addMember(org.id, 'STARTUP', 'EDITOR')).user;
  const viewer = (await addMember(org.id, 'STARTUP', 'VIEWER')).user;
  const other = await createOrg('STARTUP');
  return {
    org,
    owner: await tokenFor(owner.email),
    editor: await tokenFor(editor.email),
    viewer: await tokenFor(viewer.email),
    stranger: await tokenFor(other.owner.email),
    strangerOrg: other.org,
  };
}

export const putSection = (orgId: string, section: string, auth: string, body: object) =>
  api().put(`/api/v1/startups/${orgId}/${section}`).set('Authorization', auth).send(body);
