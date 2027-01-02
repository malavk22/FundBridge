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

let sectorId: string;
let subSectorId: string;
let otherSectorId: string;
let stageId: string;
let locationId: string;

beforeEach(async () => {
  await resetDatabase();
  await prisma.sector.deleteMany({ where: { parentId: { not: null } } });
  await prisma.sector.deleteMany();
  await prisma.location.deleteMany();
  await prisma.stage.deleteMany();
  const fintech = await prisma.sector.create({ data: { name: 'Fintech' } });
  sectorId = fintech.id;
  subSectorId = (await prisma.sector.create({ data: { name: 'Payments', parentId: sectorId } })).id;
  otherSectorId = (await prisma.sector.create({ data: { name: 'Agritech' } })).id;
  stageId = (await prisma.stage.create({ data: { code: 'MVP', label: 'MVP', sortOrder: 1 } })).id;
  locationId = (await prisma.location.create({ data: { state: 'Maharashtra', city: 'Pune' } })).id;
});

async function token(email: string) {
  return bearer((await loginAs(email)).accessToken);
}

// A startup with an owner, an editor and a viewer, and a second startup that is not theirs
async function setup() {
  const { org, owner } = await createOrg('STARTUP');
  const editor = (await addMember(org.id, 'STARTUP', 'EDITOR')).user;
  const viewer = (await addMember(org.id, 'STARTUP', 'VIEWER')).user;
  const stranger = (await createOrg('STARTUP')).owner;
  return {
    org,
    owner: await token(owner.email),
    editor: await token(editor.email),
    viewer: await token(viewer.email),
    stranger: await token(stranger.email),
  };
}

const basics = () => ({
  legalName: 'Krishi Grid Labs Pvt Ltd',
  entityType: 'PVT_LTD',
  foundedYear: 2022,
  tagline: 'Smart irrigation for small farms',
  description: 'We sell soil sensors and a farm app.',
  sectorId,
  stageId,
  locationId,
  businessType: 'SAAS',
  teamSize: 8,
});

const put = (orgId: string, section: string, auth: string, body: object) =>
  api().put(`/api/v1/startups/${orgId}/${section}`).set('Authorization', auth).send(body);

describe('GET /startups/:id', () => {
  it('needs a login', async () => {
    const { org } = await setup();

    expect((await api().get(`/api/v1/startups/${org.id}`)).status).toBe(401);
  });

  it('is 404 for an unknown id, a bad id and an investor organisation', async () => {
    const { owner } = await setup();
    const investor = (await createOrg('INVESTOR')).org;

    for (const id of ['00000000-0000-4000-8000-000000000000', 'not-an-id', investor.id]) {
      const res = await api().get(`/api/v1/startups/${id}`).set('Authorization', owner);
      expect(res.status, id).toBe(404);
    }
  });

  it('answers with profile null until the basics are saved', async () => {
    const { org, owner, stranger } = await setup();

    for (const auth of [owner, stranger]) {
      const res = await api().get(`/api/v1/startups/${org.id}`).set('Authorization', auth);
      expect(res.status).toBe(200);
      expect(res.body.data.org.id).toBe(org.id);
      expect(res.body.data.profile).toBeNull();
    }
  });

  it('shows the own team every section, the completeness and the privacy settings', async () => {
    const { org, owner, viewer } = await setup();
    await put(org.id, 'basics', owner, basics());

    const res = await api().get(`/api/v1/startups/${org.id}`).set('Authorization', viewer);

    const profile = res.body.data.profile;
    expect(profile.basics.legalName).toBe('Krishi Grid Labs Pvt Ltd');
    expect(profile.locked).toEqual([]);
    expect(profile.completenessPct).toBeGreaterThan(0);
    expect(profile.visibility.financials).toBe('CONNECTIONS_ONLY');
  });

  it('gives the own team how full each section is, and updates it when a founder is added', async () => {
    const { org, owner, viewer } = await setup();
    await put(org.id, 'basics', owner, basics());

    const before = await api().get(`/api/v1/startups/${org.id}`).set('Authorization', viewer);
    expect(before.body.data.profile.sections).toEqual({
      basics: 1,
      team: 0,
      product: 0,
      market: 0,
      traction: 0,
      financials: 0,
      round: 0,
    });

    await api()
      .post(`/api/v1/startups/${org.id}/founders`)
      .set('Authorization', owner)
      .send({ fullName: 'Aarav Patel', roleTitle: 'CEO' });
    const after = await api().get(`/api/v1/startups/${org.id}`).set('Authorization', viewer);
    expect(after.body.data.profile.sections.team).toBe(1);
  });

  it('shows other users only the public sections, without completeness or settings', async () => {
    const { org, owner, stranger } = await setup();
    await put(org.id, 'basics', owner, basics());

    const res = await api().get(`/api/v1/startups/${org.id}`).set('Authorization', stranger);

    const profile = res.body.data.profile;
    expect(profile.basics.tagline).toBe('Smart irrigation for small farms');
    expect(profile.locked).toEqual(['team', 'traction', 'financials']);
    expect(profile).not.toHaveProperty('completenessPct');
    expect(profile).not.toHaveProperty('sections');
    expect(profile).not.toHaveProperty('visibility');
  });

  it('gives the registration numbers to the own team only, even when the basics are public', async () => {
    const { org, owner, viewer, stranger } = await setup();
    const numbers = {
      cinOrLlpin: 'U01100GJ2024PTC000001',
      gstin: '24ABCDE1234F1Z5',
      dpiitNumber: 'DEMO-DIPP1',
      udyamNumber: 'DEMO-UDYAM-1',
    };
    await put(org.id, 'basics', owner, { ...basics(), ...numbers });
    const investor = await token((await createOrg('INVESTOR')).owner.email);
    const basicsFor = async (auth: string) =>
      (await api().get(`/api/v1/startups/${org.id}`).set('Authorization', auth)).body.data.profile
        .basics;

    expect(await basicsFor(viewer)).toMatchObject(numbers);
    for (const auth of [stranger, investor]) {
      const shown = await basicsFor(auth);
      expect(shown.legalName).toBe('Krishi Grid Labs Pvt Ltd');
      for (const field of Object.keys(numbers)) expect(shown).not.toHaveProperty(field);
    }
  });
});

describe('PUT /startups/:id/basics', () => {
  it('needs a login, and EDITOR permission in this organisation', async () => {
    const { org, owner, editor, viewer, stranger } = await setup();
    const url = `/api/v1/startups/${org.id}/basics`;

    expect((await api().put(url).send(basics())).status).toBe(401);
    expect((await put(org.id, 'basics', viewer, basics())).body.error.code).toBe(
      'INSUFFICIENT_PERMISSION',
    );
    expect((await put(org.id, 'basics', stranger, basics())).body.error.code).toBe('FORBIDDEN');
    expect((await put(org.id, 'basics', editor, basics())).status).toBe(200);
    expect((await put(org.id, 'basics', owner, basics())).status).toBe(200);
  });

  it('is 404 for an investor organisation, and 403 for its own investor-side owner', async () => {
    const { org, owner: ownerUser } = await createOrg('INVESTOR');

    // wrong side: the role check stops them first
    const investorSide = await token(ownerUser.email);
    expect((await put(org.id, 'basics', investorSide, basics())).status).toBe(403);

    // a founder-side user with OWNER permission passes the role and permission checks, then the service says 404
    const { user } = await createUser({ role: 'FOUNDER_OWNER' });
    await prisma.orgMember.create({
      data: { orgId: org.id, userId: user.id, permission: 'OWNER' },
    });
    const founderSide = await token(user.email);
    expect((await put(org.id, 'basics', founderSide, basics())).status).toBe(404);
  });

  it('creates the profile, a version row, an audit event and the completeness', async () => {
    const { org, editor } = await setup();

    const res = await put(org.id, 'basics', editor, basics());

    expect(res.status).toBe(200);
    expect(res.body.data.basics).toMatchObject({
      legalName: 'Krishi Grid Labs Pvt Ltd',
      teamSize: 8,
    });
    expect(res.body.data.completenessPct).toBe(20); // all 10 basics fields filled
    const profile = await prisma.startupProfile.findUniqueOrThrow({ where: { orgId: org.id } });
    const versions = await prisma.profileVersion.findMany({ where: { entityId: profile.id } });
    expect(versions).toHaveLength(1);
    expect(versions[0].entityType).toBe('STARTUP');
    expect(versions[0].changes).toMatchObject({
      legalName: { from: null, to: 'Krishi Grid Labs Pvt Ltd' },
    });
    expect(await prisma.auditEvent.count({ where: { action: 'STARTUP_PROFILE_UPDATED' } })).toBe(1);
  });

  it('keeps only what changed: a second identical save adds nothing, a real change adds one version', async () => {
    const { org, editor } = await setup();
    await put(org.id, 'basics', editor, basics());

    await put(org.id, 'basics', editor, basics());
    expect(await prisma.profileVersion.count()).toBe(1);
    expect(await prisma.auditEvent.count({ where: { action: 'STARTUP_PROFILE_UPDATED' } })).toBe(1);

    await put(org.id, 'basics', editor, { ...basics(), tagline: 'New tagline' });
    const latest = await prisma.profileVersion.findFirstOrThrow({ orderBy: { createdAt: 'desc' } });
    expect(latest.changes).toEqual({
      tagline: { from: 'Smart irrigation for small farms', to: 'New tagline' },
    });
  });

  it('clears a field that is left out or empty', async () => {
    const { org, editor } = await setup();
    await put(org.id, 'basics', editor, basics());

    const withoutDescription: Record<string, unknown> = basics();
    delete withoutDescription.description;
    const res = await put(org.id, 'basics', editor, { ...withoutDescription, tagline: '  ' });

    expect(res.body.data.basics.description).toBeNull();
    expect(res.body.data.basics.tagline).toBeNull();
  });

  it('rejects bad values, unknown fields and a missing legal name', async () => {
    const { org, editor } = await setup();
    const bad = [
      { ...basics(), tagline: 'x'.repeat(121) },
      { ...basics(), foundedYear: new Date().getFullYear() + 1 },
      { ...basics(), teamSize: 0 },
      { ...basics(), website: 'not a url' },
      { ...basics(), entityType: 'COMPANY' },
      { ...basics(), isVerified: true },
      { ...basics(), legalName: undefined },
    ];

    for (const body of bad) {
      const res = await put(org.id, 'basics', editor, body);
      expect(res.status, JSON.stringify(body)).toBe(400);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
    }
    expect(await prisma.startupProfile.count()).toBe(0);
  });

  it('rejects ids that are not in the lookup lists, and a sub-sector of another sector', async () => {
    const { org, editor } = await setup();
    const unknown = '00000000-0000-4000-8000-000000000000';

    for (const body of [
      { ...basics(), sectorId: unknown },
      { ...basics(), stageId: unknown },
      { ...basics(), locationId: unknown },
      { ...basics(), subSectorId: subSectorId, sectorId: otherSectorId },
    ]) {
      expect((await put(org.id, 'basics', editor, body)).status).toBe(400);
    }
    expect((await put(org.id, 'basics', editor, { ...basics(), subSectorId })).status).toBe(200);
  });
});

describe('PUT /startups/:id/product and /market', () => {
  it('need the basics first', async () => {
    const { org, editor } = await setup();

    const res = await put(org.id, 'product', editor, { problem: 'x' });

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('PROFILE_NOT_STARTED');
  });

  it('save the product section and check the technology level', async () => {
    const { org, editor, viewer } = await setup();
    await put(org.id, 'basics', editor, basics());

    const ok = await put(org.id, 'product', editor, { problem: 'Water is wasted', trl: 6 });
    expect(ok.body.data.product).toMatchObject({
      problem: 'Water is wasted',
      trl: 6,
      solution: null,
    });
    expect((await put(org.id, 'product', editor, { trl: 10 })).status).toBe(400);
    expect((await put(org.id, 'product', viewer, { trl: 5 })).status).toBe(403);
  });

  it('keep market sizes exact as BigInt, above 2^53, and send them as strings', async () => {
    const { org, editor } = await setup();
    await put(org.id, 'basics', editor, basics());

    const res = await put(org.id, 'market', editor, {
      tamPaise: '9007199254740993',
      samPaise: '2500000000000',
      competitors: 'Many',
    });

    expect(res.body.data.market.tamPaise).toBe('9007199254740993');
    expect(res.body.data.market.samPaise).toBe('2500000000000');
    expect(res.body.data.market.somPaise).toBeNull();
    const row = await prisma.startupProfile.findUniqueOrThrow({ where: { orgId: org.id } });
    expect(row.tamPaise).toBe(9007199254740993n);
    const version = await prisma.profileVersion.findFirstOrThrow({
      orderBy: { createdAt: 'desc' },
    });
    expect(version.changes).toMatchObject({ tamPaise: { from: null, to: '9007199254740993' } });
  });

  it('check that TAM >= SAM >= SOM, with a clear message', async () => {
    const { org, editor } = await setup();
    await put(org.id, 'basics', editor, basics());
    const message = async (body: object) => {
      const res = await put(org.id, 'market', editor, body);
      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
      return res.body.error.details[0] as { path: string[]; message: string };
    };

    expect(await message({ tamPaise: '100', samPaise: '200' })).toMatchObject({
      path: ['samPaise'],
      message: 'SAM (market you can serve) cannot be more than TAM (total market)',
    });
    expect(await message({ samPaise: '100', somPaise: '101' })).toMatchObject({
      path: ['somPaise'],
      message: 'SOM (market you can win) cannot be more than SAM (market you can serve)',
    });
    expect(await message({ tamPaise: '100', somPaise: '101' })).toMatchObject({
      path: ['somPaise'],
      message: 'SOM (market you can win) cannot be more than TAM (total market)',
    });
    expect(await prisma.profileVersion.count()).toBe(1); // only the basics were saved
  });

  it('accept equal sizes, sizes in order, and sizes that are left empty', async () => {
    const { org, editor } = await setup();
    await put(org.id, 'basics', editor, basics());

    for (const body of [
      { tamPaise: '500', samPaise: '500', somPaise: '500' },
      { tamPaise: '9007199254740993', samPaise: '9007199254740992', somPaise: '1' },
      { tamPaise: '100' },
      { samPaise: '100', somPaise: '100' },
      { somPaise: '5' },
      {},
    ]) {
      expect((await put(org.id, 'market', editor, body)).status, JSON.stringify(body)).toBe(200);
    }
  });

  it('refuse money that is not a string of digits', async () => {
    const { org, editor } = await setup();
    await put(org.id, 'basics', editor, basics());

    for (const tamPaise of [100, -5, '1.5', '12e3', '1'.repeat(19)]) {
      expect((await put(org.id, 'market', editor, { tamPaise })).status, String(tamPaise)).toBe(
        400,
      );
    }
  });
});

describe('PUT /startups/:id/privacy', () => {
  const settings = {
    privacyBasics: 'PUBLIC',
    privacyTeam: 'CONNECTIONS_ONLY',
    privacyTraction: 'VERIFIED_INVESTORS',
    privacyFinancials: 'CONNECTIONS_ONLY',
  };

  it('needs OWNER permission', async () => {
    const { org, owner, editor } = await setup();
    await put(org.id, 'basics', owner, basics());

    expect((await put(org.id, 'privacy', editor, settings)).body.error.code).toBe(
      'INSUFFICIENT_PERMISSION',
    );
    expect((await put(org.id, 'privacy', owner, settings)).status).toBe(200);
  });

  it('never lets financials be more open than CONNECTIONS_ONLY', async () => {
    const { org, owner } = await setup();
    await put(org.id, 'basics', owner, basics());

    for (const privacyFinancials of ['PUBLIC', 'VERIFIED_INVESTORS']) {
      const res = await put(org.id, 'privacy', owner, { ...settings, privacyFinancials });
      expect(res.status, privacyFinancials).toBe(400);
    }
  });

  it('hides the basics, product and market from other users when they are locked', async () => {
    const { org, owner, stranger } = await setup();
    await put(org.id, 'basics', owner, basics());
    await put(org.id, 'privacy', owner, { ...settings, privacyBasics: 'CONNECTIONS_ONLY' });

    const asStranger = await api().get(`/api/v1/startups/${org.id}`).set('Authorization', stranger);
    const asOwner = await api().get(`/api/v1/startups/${org.id}`).set('Authorization', owner);

    expect(asStranger.body.data.profile).toMatchObject({
      basics: null,
      product: null,
      market: null,
    });
    expect(asStranger.body.data.profile.locked).toContain('basics');
    expect(asOwner.body.data.profile.basics.legalName).toBe('Krishi Grid Labs Pvt Ltd');
  });

  it('is closed to the owner of another organisation, startup or investor', async () => {
    const { org, owner, stranger } = await setup();
    await put(org.id, 'basics', owner, basics());
    const investor = await token((await createOrg('INVESTOR')).owner.email);

    for (const auth of [stranger, investor]) {
      const res = await put(org.id, 'privacy', auth, settings);
      expect(res.status).toBe(403);
      expect(res.body.error.code).toBe('FORBIDDEN');
    }
  });
});
