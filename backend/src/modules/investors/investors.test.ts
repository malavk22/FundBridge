import { beforeEach, describe, expect, it } from 'vitest';
import { prisma } from '../../lib/prisma.js';
import { putInvestor, setupInvestor } from '../../test/investorKit.js';
import { api, resetDatabase } from '../../test/helpers.js';
import { seedStartupLookups } from '../../test/startupKit.js';

const profile = {
  investorType: 'ANGEL',
  yearsInvesting: 6,
  thesis: 'B2B software with real revenue',
  ticketMinPaise: '50000000',
  ticketMaxPaise: '250000000000',
  typicalChequePaise: '1000000000',
  expertise: ['SaaS', 'Fintech'],
};

const get = (orgId: string, auth?: string) => {
  const request = api().get(`/api/v1/investors/${orgId}`);
  return auth ? request.set('Authorization', auth) : request;
};

let lookups: Awaited<ReturnType<typeof seedStartupLookups>>;

beforeEach(async () => {
  await resetDatabase();
  lookups = await seedStartupLookups();
});

describe('GET /investors/:id', () => {
  it('needs a login, and a startup org is not an investor', async () => {
    const { org, startupOrg, founder } = await setupInvestor();

    expect((await get(org.id)).status).toBe(401);
    expect((await get(startupOrg.id, founder)).status).toBe(404);
    expect((await get('not-a-uuid', founder)).status).toBe(404);
  });

  it('gives profile null until the first save', async () => {
    const { org, founder } = await setupInvestor();

    const res = await get(org.id, founder);
    expect(res.status).toBe(200);
    expect(res.body.data.profile).toBeNull();
    expect(res.body.data.org.id).toBe(org.id);
  });

  it('is open to every logged-in user, but only the own team sees the completeness', async () => {
    const { org, editor, founder, stranger } = await setupInvestor();
    await putInvestor(org.id, '', editor, profile);

    const own = (await get(org.id, editor)).body.data.profile;
    expect(own.completenessPct).toBeGreaterThan(0);
    expect(own.sections).toMatchObject({ basics: expect.any(Number), portfolio: 0 });
    for (const auth of [founder, stranger]) {
      const seen = (await get(org.id, auth)).body.data.profile;
      expect(seen).toMatchObject({ investorType: 'ANGEL', thesis: profile.thesis });
      expect(seen).not.toHaveProperty('completenessPct');
      expect(seen).not.toHaveProperty('sections');
      expect(seen).not.toHaveProperty('searchVector');
      expect(seen).not.toHaveProperty('orgId');
    }
  });
});

describe('PUT /investors/:id', () => {
  it('creates the profile with exact money, a version and an audit event', async () => {
    const { org, editor } = await setupInvestor();

    const res = await putInvestor(org.id, '', editor, profile);
    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({
      investorType: 'ANGEL',
      isAccredited: false,
      openToInvest: true,
      leadsRounds: false,
      ticketMinPaise: '50000000',
      ticketMaxPaise: '250000000000',
      expertise: ['SaaS', 'Fintech'],
      preferences: [],
    });
    const stored = await prisma.investorProfile.findUniqueOrThrow({ where: { orgId: org.id } });
    expect(stored.ticketMaxPaise).toBe(250000000000n);

    const versions = await prisma.profileVersion.findMany({ where: { entityType: 'INVESTOR' } });
    expect(versions).toHaveLength(1);
    expect(versions[0]?.entityId).toBe(stored.id);
    expect(await prisma.auditEvent.count({ where: { action: 'INVESTOR_PROFILE_UPDATED' } })).toBe(
      1,
    );
  });

  it('replaces the whole profile: a field left out is cleared', async () => {
    const { org, editor } = await setupInvestor();
    await putInvestor(org.id, '', editor, profile);

    const res = await putInvestor(org.id, '', editor, { investorType: 'VC_FUND' });
    expect(res.body.data).toMatchObject({ investorType: 'VC_FUND', thesis: null, expertise: [] });
    expect(res.body.data.ticketMaxPaise).toBeNull();
    const last = await prisma.profileVersion.findFirstOrThrow({ orderBy: { createdAt: 'desc' } });
    expect(last.changes).toMatchObject({
      investorType: { from: 'ANGEL', to: 'VC_FUND' },
      ticketMaxPaise: { from: '250000000000', to: null },
    });
  });

  it('saves nothing for a save that changes nothing', async () => {
    const { org, editor } = await setupInvestor();
    await putInvestor(org.id, '', editor, profile);
    await putInvestor(org.id, '', editor, profile);

    expect(await prisma.profileVersion.count()).toBe(1);
    expect(await prisma.auditEvent.count({ where: { action: 'INVESTOR_PROFILE_UPDATED' } })).toBe(
      1,
    );
  });

  it('is for editors of the own investor org only', async () => {
    const { org, owner, viewer, stranger, founder } = await setupInvestor();

    expect((await putInvestor(org.id, '', owner, profile)).status).toBe(200);
    const asViewer = await putInvestor(org.id, '', viewer, profile);
    expect(asViewer.body.error.code).toBe('INSUFFICIENT_PERMISSION');
    for (const auth of [stranger, founder]) {
      expect((await putInvestor(org.id, '', auth, profile)).body.error.code).toBe('FORBIDDEN');
    }
    expect((await api().put(`/api/v1/investors/${org.id}`).send(profile)).status).toBe(401);
  });

  it('refuses bad bodies', async () => {
    const { org, editor } = await setupInvestor();
    const bad = (body: object) => putInvestor(org.id, '', editor, body);

    expect((await bad({})).status).toBe(400); // no investor type
    expect((await bad({ investorType: 'WIZARD' })).status).toBe(400);
    expect((await bad({ ...profile, orgId: 'x' })).status).toBe(400); // unknown field
    expect((await bad({ ...profile, ticketMinPaise: 5000000 })).status).toBe(400); // number, not string
    expect((await bad({ ...profile, ticketMaxPaise: '1'.repeat(19) })).status).toBe(400);
    expect((await bad({ ...profile, yearsInvesting: -1 })).status).toBe(400);
    expect((await bad({ ...profile, expertise: [''] })).status).toBe(400);
    expect(await prisma.investorProfile.count()).toBe(0);
  });

  it('keeps the tickets in order: smallest <= typical <= largest', async () => {
    const { org, editor } = await setupInvestor();
    const bad = async (tickets: object, field: string, message: string) => {
      const res = await putInvestor(org.id, '', editor, { investorType: 'ANGEL', ...tickets });
      expect(res.status).toBe(400);
      expect(res.body.error.details[0].path).toEqual([field]);
      expect(res.body.error.details[0].message).toBe(message);
    };

    await bad(
      { ticketMinPaise: '500', ticketMaxPaise: '100' },
      'ticketMaxPaise',
      'Largest ticket cannot be less than the smallest ticket',
    );
    await bad(
      { ticketMinPaise: '500', typicalChequePaise: '100' },
      'typicalChequePaise',
      'Typical cheque cannot be less than the smallest ticket',
    );
    await bad(
      { ticketMaxPaise: '500', typicalChequePaise: '900' },
      'typicalChequePaise',
      'Typical cheque cannot be more than the largest ticket',
    );
    // equal values and empty amounts are fine
    const ok = await putInvestor(org.id, '', editor, {
      investorType: 'ANGEL',
      ticketMinPaise: '500',
      ticketMaxPaise: '500',
      typicalChequePaise: '500',
    });
    expect(ok.status).toBe(200);
  });

  it('counts in the completeness: type alone is 6.25, preferences and portfolio add more', async () => {
    const { org, editor } = await setupInvestor();
    const pct = async () =>
      Number(
        (await prisma.investorProfile.findUniqueOrThrow({ where: { orgId: org.id } }))
          .completenessPct,
      );

    await putInvestor(org.id, '', editor, { investorType: 'ANGEL' });
    expect(await pct()).toBe(6.25);

    await putInvestor(org.id, '/preferences', editor, {
      preferences: [{ kind: 'SECTOR', refId: lookups.sectorId }],
    });
    expect(await pct()).toBe(12.5); // thesis part: one sector preference

    await putInvestor(org.id, '/preferences', editor, { preferences: [] });
    expect(await pct()).toBe(6.25);
  });
});

describe('PUT /investors/:id/preferences', () => {
  it('needs the profile first', async () => {
    const { org, editor } = await setupInvestor();

    const res = await putInvestor(org.id, '/preferences', editor, { preferences: [] });
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('PROFILE_NOT_STARTED');
  });

  it('replaces every row, stores a repeated preference once and shows them on the profile', async () => {
    const { org, editor, founder } = await setupInvestor();
    await putInvestor(org.id, '', editor, profile);
    const other = await prisma.sector.create({ data: { name: 'Health' } });

    const first = await putInvestor(org.id, '/preferences', editor, {
      preferences: [
        { kind: 'SECTOR', refId: lookups.sectorId },
        { kind: 'SECTOR', refId: lookups.sectorId },
        { kind: 'STAGE', refId: lookups.stageId },
        { kind: 'LOCATION', refId: lookups.locationId },
        { kind: 'AVOID_SECTOR', refId: other.id },
        { kind: 'INSTRUMENT', value: 'SAFE' },
        { kind: 'BUSINESS_TYPE', value: 'SAAS' },
      ],
    });
    expect(first.status).toBe(200);
    expect(first.body.data).toHaveLength(6);
    expect(await prisma.investorPreference.count()).toBe(6);

    const second = await putInvestor(org.id, '/preferences', editor, {
      preferences: [{ kind: 'INSTRUMENT', value: 'EQUITY' }],
    });
    expect(second.body.data).toEqual([{ kind: 'INSTRUMENT', refId: null, value: 'EQUITY' }]);
    expect(await prisma.investorPreference.count()).toBe(1);
    const shown = (await get(org.id, founder)).body.data.profile.preferences;
    expect(shown).toEqual([{ kind: 'INSTRUMENT', refId: null, value: 'EQUITY' }]);

    expect(await prisma.profileVersion.count({ where: { entityType: 'INVESTOR' } })).toBe(3);
  });

  it('saves nothing when the same set is sent again', async () => {
    const { org, editor } = await setupInvestor();
    await putInvestor(org.id, '', editor, profile);
    const body = { preferences: [{ kind: 'STAGE', refId: lookups.stageId }] };
    await putInvestor(org.id, '/preferences', editor, body);
    await putInvestor(org.id, '/preferences', editor, body);

    expect(await prisma.profileVersion.count()).toBe(2); // the profile, then the preferences once
  });

  it('refuses unknown ids, a sector that is both wanted and avoided, and bad bodies', async () => {
    const { org, editor } = await setupInvestor();
    await putInvestor(org.id, '', editor, profile);
    const send = (preferences: object[]) =>
      putInvestor(org.id, '/preferences', editor, { preferences });
    const unknown = '3f6c3a52-0c1e-4d6c-9d3b-6f0f7c0e1a11';

    expect((await send([{ kind: 'SECTOR', refId: unknown }])).status).toBe(400);
    expect((await send([{ kind: 'STAGE', refId: lookups.sectorId }])).status).toBe(400);
    const both = await send([
      { kind: 'SECTOR', refId: lookups.sectorId },
      { kind: 'AVOID_SECTOR', refId: lookups.sectorId },
    ]);
    expect(both.status).toBe(400);
    expect(both.body.error.message).toBe('A sector cannot be both preferred and avoided');
    expect((await send([{ kind: 'SECTOR' }])).status).toBe(400); // no refId
    expect((await send([{ kind: 'INSTRUMENT', value: 'GOLD' }])).status).toBe(400);
    expect((await send([{ kind: 'STAGE', refId: lookups.stageId, value: 'x' }])).status).toBe(400);
    expect((await send([{ kind: 'COLOUR', value: 'red' }])).status).toBe(400);
    expect(await prisma.investorPreference.count()).toBe(0);
  });

  it('is for editors of the own investor org only', async () => {
    const { org, editor, viewer, stranger } = await setupInvestor();
    await putInvestor(org.id, '', editor, profile);
    const body = { preferences: [{ kind: 'STAGE', refId: lookups.stageId }] };

    const asViewer = await putInvestor(org.id, '/preferences', viewer, body);
    expect(asViewer.body.error.code).toBe('INSUFFICIENT_PERMISSION');
    const asStranger = await putInvestor(org.id, '/preferences', stranger, body);
    expect(asStranger.body.error.code).toBe('FORBIDDEN');
    expect(await prisma.investorPreference.count()).toBe(0);
  });
});
