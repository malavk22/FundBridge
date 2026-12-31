import { beforeEach, describe, expect, it } from 'vitest';
import { prisma } from '../../lib/prisma.js';
import { api, resetDatabase } from '../../test/helpers.js';
import { putSection, seedStartupLookups, setupStartup } from '../../test/startupKit.js';

let basics: object;

beforeEach(async () => {
  await resetDatabase();
  basics = {
    legalName: 'Krishi Grid Labs Pvt Ltd',
    entityType: 'PVT_LTD',
    foundedYear: 2022,
    tagline: 'Smart irrigation',
    description: 'Soil sensors and a farm app.',
    businessType: 'SAAS',
    teamSize: 8,
    ...(await seedStartupLookups()),
  };
});

// One valid body per list, a change for PATCH, and a body that must be refused
const samples = {
  founders: {
    section: 'team',
    create: { fullName: 'Aarav Patel', roleTitle: 'CEO' },
    patch: { roleTitle: 'CTO' },
    bad: { roleTitle: 'CEO' },
  },
  metrics: {
    section: 'traction',
    create: { month: '2026-01', mrrPaise: '32000000', customers: 40 },
    patch: { customers: 55 },
    bad: { month: '2026-13' },
  },
  financials: {
    section: 'financials',
    create: { fiscalYear: 'FY25', revenuePaise: '1200000000' },
    patch: { isAudited: true },
    bad: { fiscalYear: '2025' },
  },
  'prior-funding': {
    section: 'financials',
    create: { roundName: 'Seed', amountPaise: '4000000000', date: '2025-03-10' },
    patch: { roundName: 'Pre-seed' },
    bad: { date: '10/03/2025' },
  },
  achievements: {
    section: 'basics',
    create: { kind: 'AWARD', title: 'Best AgriTech startup', date: '2025-11-02' },
    patch: { title: 'Best AgriTech startup 2025' },
    bad: { kind: 'PRIZE', title: 'x' },
  },
  ip: {
    section: 'basics',
    create: { kind: 'PATENT', title: 'Soil probe', status: 'FILED' },
    patch: { status: 'GRANTED' },
    bad: { kind: 'PATENT' },
  },
  risks: {
    section: 'financials',
    create: { kind: 'KEY_RISK', description: 'Depends on the monsoon' },
    patch: { description: 'Depends on the rain' },
    bad: { kind: 'KEY_RISK' },
  },
} as const;

type Verb = 'get' | 'post' | 'patch' | 'delete';
const call = (verb: Verb, orgId: string, path: string, auth?: string, body?: object) => {
  const request = api()[verb](`/api/v1/startups/${orgId}/${path}`);
  if (auth) request.set('Authorization', auth);
  return body ? request.send(body) : request;
};

describe.each(Object.entries(samples))('/startups/:id/%s', (path, sample) => {
  it('needs a login', async () => {
    const { org } = await setupStartup();

    expect((await call('get', org.id, path)).status).toBe(401);
    expect((await call('post', org.id, path, undefined, sample.create)).status).toBe(401);
  });

  it('is empty before the basics are saved, and refuses new rows until then', async () => {
    const { org, editor } = await setupStartup();

    expect((await call('get', org.id, path, editor)).body.data).toEqual([]);
    const res = await call('post', org.id, path, editor, sample.create);
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('PROFILE_NOT_STARTED');
  });

  it('creates, lists, edits and deletes a row, with a version and an audit event for each', async () => {
    const { org, editor } = await setupStartup();
    await putSection(org.id, 'basics', editor, basics);

    const created = await call('post', org.id, path, editor, sample.create);
    expect(created.status).toBe(201);
    expect(created.body.data.id).toBeTruthy();
    expect(created.body.data).not.toHaveProperty('startupId');
    expect(created.body.data).not.toHaveProperty('createdAt');
    const id = created.body.data.id;
    expect((await call('get', org.id, path, editor)).body.data).toHaveLength(1);

    const edited = await call('patch', org.id, `${path}/${id}`, editor, sample.patch);
    expect(edited.status).toBe(200);
    expect(edited.body.data).toMatchObject(sample.patch);

    expect((await call('delete', org.id, `${path}/${id}`, editor)).status).toBe(204);
    expect((await call('get', org.id, path, editor)).body.data).toEqual([]);

    const versions = await prisma.profileVersion.findMany({ orderBy: { createdAt: 'asc' } });
    const changes = versions.slice(1).map((v) => v.changes) as { list: string; action: string }[];
    expect(changes.map((c) => [c.list, c.action])).toEqual([
      [path, 'CREATE'],
      [path, 'UPDATE'],
      [path, 'DELETE'],
    ]);
    expect(await prisma.auditEvent.count({ where: { action: 'STARTUP_PROFILE_UPDATED' } })).toBe(4);
  });

  it('lets a viewer read but not change, and keeps strangers out of the changes', async () => {
    const { org, editor, viewer, stranger } = await setupStartup();
    await putSection(org.id, 'basics', editor, basics);
    const id = (await call('post', org.id, path, editor, sample.create)).body.data.id;

    expect((await call('get', org.id, path, viewer)).body.data).toHaveLength(1);
    for (const [verb, url, body] of [
      ['post', path, sample.create],
      ['patch', `${path}/${id}`, sample.patch],
      ['delete', `${path}/${id}`, undefined],
    ] as const) {
      const asViewer = await call(verb, org.id, url, viewer, body);
      expect(asViewer.body.error.code, `viewer ${verb}`).toBe('INSUFFICIENT_PERMISSION');
      const asStranger = await call(verb, org.id, url, stranger, body);
      expect(asStranger.body.error.code, `stranger ${verb}`).toBe('FORBIDDEN');
    }
    expect((await call('get', org.id, path, editor)).body.data).toHaveLength(1);
  });

  it('never touches a row of another startup, even with the right id in your own address', async () => {
    const { org, editor, stranger, strangerOrg } = await setupStartup();
    await putSection(org.id, 'basics', editor, basics);
    await putSection(strangerOrg.id, 'basics', stranger, basics);
    const theirs = (await call('post', strangerOrg.id, path, stranger, sample.create)).body.data.id;

    const patch = await call('patch', org.id, `${path}/${theirs}`, editor, sample.patch);
    const remove = await call('delete', org.id, `${path}/${theirs}`, editor);

    expect([patch.status, remove.status]).toEqual([404, 404]);
    expect((await call('get', strangerOrg.id, path, stranger)).body.data).toHaveLength(1);
    expect((await call('patch', org.id, `${path}/not-an-id`, editor, sample.patch)).status).toBe(
      404,
    );
  });

  it('shows other users the list only when its section is open to them', async () => {
    const { org, owner, editor, stranger } = await setupStartup();
    await putSection(org.id, 'basics', editor, basics);
    await call('post', org.id, path, editor, sample.create);
    const openByDefault = sample.section === 'basics'; // privacy_basics is PUBLIC by default

    const res = await call('get', org.id, path, stranger);
    expect(res.status).toBe(openByDefault ? 200 : 403);
    if (openByDefault) expect(res.body.data).toHaveLength(1);
    else expect(res.body.error.code).toBe('SECTION_LOCKED');

    await putSection(org.id, 'privacy', owner, {
      privacyBasics: 'CONNECTIONS_ONLY',
      privacyTeam: 'PUBLIC',
      privacyTraction: 'PUBLIC',
      privacyFinancials: 'CONNECTIONS_ONLY',
    });
    const after = await call('get', org.id, path, stranger);
    const stillOpen = sample.section === 'team' || sample.section === 'traction';
    expect(after.status).toBe(stillOpen ? 200 : 403);
  });

  it('refuses a bad body, an unknown field and an empty edit', async () => {
    const { org, editor } = await setupStartup();
    await putSection(org.id, 'basics', editor, basics);
    const id = (await call('post', org.id, path, editor, sample.create)).body.data.id;

    for (const body of [sample.bad, { ...sample.create, isVerified: true }]) {
      expect((await call('post', org.id, path, editor, body)).status, JSON.stringify(body)).toBe(
        400,
      );
    }
    expect((await call('patch', org.id, `${path}/${id}`, editor, {})).status).toBe(400);
    expect((await call('patch', org.id, `${path}/${id}`, editor, { startupId: id })).status).toBe(
      400,
    );
  });

  it('saves nothing for an edit that changes nothing', async () => {
    const { org, editor } = await setupStartup();
    await putSection(org.id, 'basics', editor, basics);
    const id = (await call('post', org.id, path, editor, sample.create)).body.data.id;
    const before = await prisma.profileVersion.count();

    const res = await call('patch', org.id, `${path}/${id}`, editor, sample.create);

    expect(res.status).toBe(200);
    expect(await prisma.profileVersion.count()).toBe(before);
  });
});

describe('founders', () => {
  it('keep their own settings when another field is edited, and keep lists exact', async () => {
    const { org, editor } = await setupStartup();
    await putSection(org.id, 'basics', editor, basics);
    const education = [{ degree: 'B.Tech', institution: 'IIT Bombay', year: 2015 }];
    const created = await call('post', org.id, 'founders', editor, {
      fullName: 'Aarav Patel',
      roleTitle: 'CEO',
      isFullTime: false,
      pastStartupsCount: 2,
      equityPct: 40.555,
      education,
    });
    const id = created.body.data.id;

    const res = await call('patch', org.id, `founders/${id}`, editor, { roleTitle: 'CTO' });

    expect(res.body.data).toMatchObject({
      roleTitle: 'CTO',
      isFullTime: false, // a PATCH must not bring back the default
      pastStartupsCount: 2,
      equityPct: 40.56, // a number with 2 decimals, not a string
      education,
    });
    const same = await call('patch', org.id, `founders/${id}`, editor, { education });
    expect(same.status).toBe(200);
    expect(await prisma.profileVersion.count()).toBe(3); // basics, create, one update
  });

  it('count in the completeness: the first founder adds 20, removing the last one takes it back', async () => {
    const { org, editor } = await setupStartup();
    await putSection(org.id, 'basics', editor, basics);
    const pct = async () =>
      Number(
        (await prisma.startupProfile.findUniqueOrThrow({ where: { orgId: org.id } }))
          .completenessPct,
      );
    expect(await pct()).toBe(20);

    const id = (await call('post', org.id, 'founders', editor, samples.founders.create)).body.data
      .id;
    expect(await pct()).toBe(40);

    await call('delete', org.id, `founders/${id}`, editor);
    expect(await pct()).toBe(20);
  });

  it('cannot hold more than 100% equity together', async () => {
    const { org, editor } = await setupStartup();
    await putSection(org.id, 'basics', editor, basics);
    const add = (name: string, equityPct: number) =>
      call('post', org.id, 'founders', editor, { fullName: name, roleTitle: 'Founder', equityPct });

    const first = await add('Aarav', 60);
    expect(first.status).toBe(201);
    const second = await add('Diya', 40.5);
    expect(second.status).toBe(400);
    expect(second.body.error.code).toBe('VALIDATION_ERROR');
    expect(second.body.error.message).toBe(
      'Founder equity cannot add up to more than 100% (the other founders already hold 60%)',
    );
    expect(second.body.error.details[0].path).toEqual(['equityPct']);

    // exactly 100 is fine, and a row may be edited up to the room that is left
    const diya = await add('Diya', 40);
    expect(diya.status).toBe(201);
    const tooMuch = await call('patch', org.id, `founders/${first.body.data.id}`, editor, {
      equityPct: 61,
    });
    expect(tooMuch.status).toBe(400);
    const sameValue = await call('patch', org.id, `founders/${first.body.data.id}`, editor, {
      equityPct: 60,
    });
    expect(sameValue.status).toBe(200);
    // an edit that does not touch equity is never blocked, and room frees up when a founder is removed
    const rename = await call('patch', org.id, `founders/${diya.body.data.id}`, editor, {
      roleTitle: 'COO',
    });
    expect(rename.status).toBe(200);
    await call('delete', org.id, `founders/${diya.body.data.id}`, editor);
    expect((await add('Kabir', 40)).status).toBe(201);
    expect(await prisma.founder.count()).toBe(2);
  });
});

describe('metrics', () => {
  it('are one row per month, stored as the first of the month, with exact money', async () => {
    const { org, editor } = await setupStartup();
    await putSection(org.id, 'basics', editor, basics);

    const res = await call('post', org.id, 'metrics', editor, {
      month: '2026-03',
      mrrPaise: '9007199254740993',
      churnPct: 2.5,
    });

    expect(res.body.data).toMatchObject({
      month: '2026-03-01',
      mrrPaise: '9007199254740993',
      churnPct: 2.5,
    });
    const row = await prisma.metricSnapshot.findFirstOrThrow();
    expect(row.mrrPaise).toBe(9007199254740993n);
    const again = await call('post', org.id, 'metrics', editor, { month: '2026-03' });
    expect(again.status).toBe(409);
    expect(again.body.error.code).toBe('ALREADY_EXISTS');
    expect(await prisma.metricSnapshot.count()).toBe(1);
  });

  it('cannot be moved onto a month that already has a row', async () => {
    const { org, editor } = await setupStartup();
    await putSection(org.id, 'basics', editor, basics);
    await call('post', org.id, 'metrics', editor, { month: '2026-01' });
    const second = await call('post', org.id, 'metrics', editor, { month: '2026-02' });

    const res = await call('patch', org.id, `metrics/${second.body.data.id}`, editor, {
      month: '2026-01',
    });

    expect(res.status).toBe(409);
  });

  it('give traction 15 points once there are 3 months, and are listed newest first', async () => {
    const { org, editor } = await setupStartup();
    await putSection(org.id, 'basics', editor, basics);
    const pct = async () =>
      Number(
        (await prisma.startupProfile.findUniqueOrThrow({ where: { orgId: org.id } }))
          .completenessPct,
      );

    for (const month of ['2026-01', '2026-02'])
      await call('post', org.id, 'metrics', editor, { month });
    expect(await pct()).toBe(20);
    await call('post', org.id, 'metrics', editor, { month: '2026-03' });
    expect(await pct()).toBe(35);

    const list = await call('get', org.id, 'metrics', editor);
    expect(list.body.data.map((m: { month: string }) => m.month)).toEqual([
      '2026-03-01',
      '2026-02-01',
      '2026-01-01',
    ]);
  });
});

describe('metrics privacy', () => {
  const money = ['mrrPaise', 'revenuePaise', 'cacPaise', 'ltvPaise', 'burnPaise', 'cashPaise'];
  const plain = ['customers', 'activeUsers', 'churnPct', 'grossMarginPct'];
  const row = {
    month: '2026-03',
    mrrPaise: '32000000',
    revenuePaise: '96000000',
    cacPaise: '150000',
    ltvPaise: '900000',
    burnPaise: '12000000',
    cashPaise: '480000000',
    customers: 40,
    activeUsers: 300,
    churnPct: 2.5,
    grossMarginPct: 71,
  };
  const everythingPublic = {
    privacyBasics: 'PUBLIC',
    privacyTeam: 'PUBLIC',
    privacyTraction: 'PUBLIC',
    privacyFinancials: 'CONNECTIONS_ONLY',
  };

  it('keeps every money field for connections, even when the traction section is public', async () => {
    const { org, owner, editor, viewer, stranger } = await setupStartup();
    await putSection(org.id, 'basics', editor, basics);
    await call('post', org.id, 'metrics', editor, row);
    await putSection(org.id, 'privacy', owner, everythingPublic);

    const seen = (await call('get', org.id, 'metrics', stranger)).body.data;
    expect(seen).toHaveLength(1);
    for (const field of plain) expect(seen[0][field], field).toBe(row[field as keyof typeof row]);
    expect(seen[0].month).toBe('2026-03-01');
    for (const field of money) expect(seen[0], field).not.toHaveProperty(field);
    expect(Object.keys(seen[0]).filter((key) => key.endsWith('Paise'))).toEqual([]);

    // the own team, viewers included, still sees everything
    for (const auth of [editor, viewer]) {
      const own = (await call('get', org.id, 'metrics', auth)).body.data[0];
      for (const field of money) expect(own[field], field).toBe(row[field as keyof typeof row]);
    }
  });

  it('follows the traction setting for the other figures', async () => {
    const { org, owner, editor, stranger } = await setupStartup();
    await putSection(org.id, 'basics', editor, basics);
    await call('post', org.id, 'metrics', editor, row);

    // traction is not public: locked as a whole
    await putSection(org.id, 'privacy', owner, {
      ...everythingPublic,
      privacyTraction: 'CONNECTIONS_ONLY',
    });
    const locked = await call('get', org.id, 'metrics', stranger);
    expect(locked.status).toBe(403);
    expect(locked.body.error.code).toBe('SECTION_LOCKED');
  });
});

describe('financials', () => {
  it('give the financials 10 points with the first statement', async () => {
    const { org, editor } = await setupStartup();
    await putSection(org.id, 'basics', editor, basics);

    await call('post', org.id, 'financials', editor, samples.financials.create);

    const profile = await prisma.startupProfile.findUniqueOrThrow({ where: { orgId: org.id } });
    expect(Number(profile.completenessPct)).toBe(30);
  });
});

describe('GET /startups/:id/versions', () => {
  it('lists the edits newest first, with who made them, for the own team only', async () => {
    const { org, editor, viewer, stranger } = await setupStartup();
    expect((await call('get', org.id, 'versions', viewer)).body.data).toEqual([]);
    await putSection(org.id, 'basics', editor, basics);
    await call('post', org.id, 'founders', editor, samples.founders.create);

    const res = await call('get', org.id, 'versions', viewer);

    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(2);
    expect(res.body.data[0].changes).toMatchObject({ list: 'founders', action: 'CREATE' });
    expect(res.body.data[0].changer.fullName).toMatch(/^Test User/);
    expect(res.body.data[1].changes.legalName.to).toBe('Krishi Grid Labs Pvt Ltd');
    expect((await call('get', org.id, 'versions', stranger)).body.error.code).toBe('FORBIDDEN');
    expect((await call('get', org.id, 'versions')).status).toBe(401);
  });

  it('records what a deleted row held', async () => {
    const { org, editor } = await setupStartup();
    await putSection(org.id, 'basics', editor, basics);
    const id = (await call('post', org.id, 'risks', editor, samples.risks.create)).body.data.id;
    await call('delete', org.id, `risks/${id}`, editor);

    const res = await call('get', org.id, 'versions', editor);

    expect(res.body.data[0].changes.action).toBe('DELETE');
    expect(res.body.data[0].changes.fields.description).toEqual({
      from: 'Depends on the monsoon',
      to: null,
    });
  });
});
