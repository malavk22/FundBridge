import { Prisma } from '@prisma/client';
import { beforeEach, describe, expect, it } from 'vitest';
import { prisma } from '../../lib/prisma.js';
import { api, bearer, createOrg, loginAs, resetDatabase } from '../../test/helpers.js';
import { putSection, seedStartupLookups, setupStartup } from '../../test/startupKit.js';

const round = {
  amountPaise: '5000000000',
  instrument: 'EQUITY',
  preMoneyPaise: '20000000000',
  minTicketPaise: '250000000',
  closeDate: '2027-06-30',
  milestones: 'Launch in 3 cities',
};
const usage = {
  items: [
    { category: 'PRODUCT', pct: 40 },
    { category: 'HIRING', pct: 35.5 },
    { category: 'MARKETING', pct: 24.5 },
  ],
};

let basics: object;

beforeEach(async () => {
  await resetDatabase();
  basics = {
    legalName: 'Krishi Grid Labs Pvt Ltd',
    entityType: 'PVT_LTD',
    foundedYear: 2022,
    tagline: 'Smart irrigation',
    ...(await seedStartupLookups()),
  };
});

const call = (
  verb: 'get' | 'post' | 'patch' | 'put',
  path: string,
  auth?: string,
  body?: object,
) => {
  const request = api()[verb](`/api/v1/rounds${path}`);
  if (auth) request.set('Authorization', auth);
  return body ? request.send(body) : request;
};

// A startup with its basics saved, plus an investor user
async function setup() {
  const kit = await setupStartup();
  await putSection(kit.org.id, 'basics', kit.editor, basics);
  const investor = await createOrg('INVESTOR');
  const investorAuth = bearer((await loginAs(investor.owner.email)).accessToken);
  return { ...kit, investor: investorAuth };
}

const create = async (auth: string, body: object = round) =>
  (await call('post', '', auth, body)).body.data;

// A draft with the use of funds filled in, ready to open
async function readyRound(auth: string) {
  const { id } = await create(auth);
  await call('put', `/${id}/fund-usage`, auth, usage);
  return id as string;
}

describe('POST /rounds', () => {
  it('needs a login, a founder, EDITOR permission and a started profile', async () => {
    const { editor, viewer, investor } = await setup();
    const fresh = await setupStartup(); // no basics saved

    expect((await call('post', '', undefined, round)).status).toBe(401);
    expect((await call('post', '', investor, round)).status).toBe(403);
    const asViewer = await call('post', '', viewer, round);
    expect(asViewer.body.error.code).toBe('INSUFFICIENT_PERMISSION');
    const early = await call('post', '', fresh.editor, round);
    expect(early.status).toBe(409);
    expect(early.body.error.code).toBe('PROFILE_NOT_STARTED');
    expect((await call('post', '', editor, round)).status).toBe(201);
    expect(await prisma.fundingRound.count()).toBe(1);
  });

  it('creates a draft for the own startup, with exact money, the disclaimer, a version, an audit event and completeness', async () => {
    const { org, editor } = await setup();

    const res = await call('post', '', editor, round);
    expect(res.status).toBe(201);
    expect(res.body.data).toMatchObject({
      orgId: org.id,
      status: 'DRAFT',
      amountPaise: '5000000000',
      preMoneyPaise: '20000000000',
      minTicketPaise: '250000000',
      closeDate: '2027-06-30',
      instrument: 'EQUITY',
      openedAt: null,
      fundUsage: [],
    });
    expect(res.body.data.disclaimer).toContain('does not handle money');
    expect(res.body.data).not.toHaveProperty('startupId');

    const versions = await prisma.profileVersion.findMany({ where: { entityType: 'ROUND' } });
    expect(versions).toHaveLength(1);
    expect(versions[0]?.entityId).toBe(res.body.data.id);
    expect(await prisma.auditEvent.count({ where: { action: 'ROUND_CREATED' } })).toBe(1);
    const profile = await prisma.startupProfile.findUniqueOrThrow({ where: { orgId: org.id } });
    expect(Number(profile.completenessPct)).toBeGreaterThanOrEqual(10);
  });

  it('refuses bad bodies', async () => {
    const { editor } = await setup();
    const bad = (body: object) => call('post', '', editor, body);

    expect((await bad({})).status).toBe(400);
    expect((await bad({ ...round, amountPaise: 5000000000 })).status).toBe(400); // number, not string
    expect((await bad({ ...round, amountPaise: '0' })).status).toBe(400);
    expect((await bad({ ...round, minTicketPaise: '0' })).status).toBe(400);
    expect((await bad({ ...round, instrument: 'BITCOIN' })).status).toBe(400);
    expect((await bad({ ...round, closeDate: '30/06/2027' })).status).toBe(400);
    expect((await bad({ ...round, status: 'OPEN' })).status).toBe(400); // unknown field
    expect((await bad({ ...round, startupId: 'x' })).status).toBe(400);
    const tooBig = await bad({ ...round, minTicketPaise: '5000000001' });
    expect(tooBig.status).toBe(400);
    expect(tooBig.body.error.details[0].path).toEqual(['minTicketPaise']);
    expect(await prisma.fundingRound.count()).toBe(0);
  });
});

describe('GET /rounds/:id', () => {
  it('shows a draft to the own team only, and an open round to every logged-in user', async () => {
    const { editor, viewer, stranger, investor } = await setup();
    const id = await readyRound(editor);

    expect((await call('get', `/${id}`)).status).toBe(401);
    expect((await call('get', `/${id}`, viewer)).status).toBe(200);
    for (const auth of [stranger, investor]) {
      expect((await call('get', `/${id}`, auth)).status).toBe(404);
    }
    expect((await call('get', '/not-a-uuid', editor)).status).toBe(404);
    expect((await call('get', '/3f6c3a52-0c1e-4d6c-9d3b-6f0f7c0e1a11', editor)).status).toBe(404);

    await call('post', `/${id}/open`, editor);
    for (const auth of [stranger, investor]) {
      const res = await call('get', `/${id}`, auth);
      expect(res.status).toBe(200);
      expect(res.body.data.status).toBe('OPEN');
      expect(res.body.data.fundUsage).toHaveLength(3);
    }
  });
});

describe('PATCH /rounds/:id', () => {
  it('changes only the fields sent, and records the change', async () => {
    const { editor } = await setup();
    const { id } = await create(editor);

    const res = await call('patch', `/${id}`, editor, { instrument: 'SAFE', milestones: '' });
    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({
      instrument: 'SAFE',
      milestones: null,
      amountPaise: '5000000000',
      closeDate: '2027-06-30',
    });
    const last = await prisma.profileVersion.findFirstOrThrow({
      where: { entityType: 'ROUND' },
      orderBy: { createdAt: 'desc' },
    });
    expect(last.changes).toMatchObject({ instrument: { from: 'EQUITY', to: 'SAFE' } });
    expect(await prisma.auditEvent.count({ where: { action: 'ROUND_UPDATED' } })).toBe(1);
  });

  it('saves nothing for an edit that changes nothing', async () => {
    const { editor } = await setup();
    const { id } = await create(editor);
    await call('patch', `/${id}`, editor, { instrument: 'SAFE' });
    const versions = await prisma.profileVersion.count();

    expect((await call('patch', `/${id}`, editor, { instrument: 'SAFE' })).status).toBe(200);
    expect(await prisma.profileVersion.count()).toBe(versions);
    expect(await prisma.auditEvent.count({ where: { action: 'ROUND_UPDATED' } })).toBe(1);
  });

  it('keeps the minimum ticket under the amount, also when only one of them is sent', async () => {
    const { editor } = await setup();
    const { id } = await create(editor);

    expect((await call('patch', `/${id}`, editor, { amountPaise: '100' })).status).toBe(400);
    expect((await call('patch', `/${id}`, editor, { minTicketPaise: '9999999999' })).status).toBe(
      400,
    );
    const both = await call('patch', `/${id}`, editor, {
      amountPaise: '900',
      minTicketPaise: '900',
    });
    expect(both.status).toBe(200);
  });

  it('refuses an empty edit, an unknown field and a status change', async () => {
    const { editor } = await setup();
    const { id } = await create(editor);

    expect((await call('patch', `/${id}`, editor, {})).status).toBe(400);
    expect((await call('patch', `/${id}`, editor, { status: 'OPEN' })).status).toBe(400);
    expect((await call('patch', `/${id}`, editor, { instrument: 'COIN' })).status).toBe(400);
  });

  it('is for editors of the own startup only', async () => {
    const { editor, viewer, stranger, investor } = await setup();
    const { id } = await create(editor);
    await call('put', `/${id}/fund-usage`, editor, usage);
    await call('post', `/${id}/open`, editor); // open, so the others can see it and the answer is a plain 403

    const asViewer = await call('patch', `/${id}`, viewer, { instrument: 'SAFE' });
    expect(asViewer.body.error.code).toBe('INSUFFICIENT_PERMISSION');
    for (const auth of [stranger, investor]) {
      const res = await call('patch', `/${id}`, auth, { instrument: 'SAFE' });
      expect(res.body.error.code).toBe('FORBIDDEN');
    }
    expect((await prisma.fundingRound.findUniqueOrThrow({ where: { id } })).instrument).toBe(
      'EQUITY',
    );
  });

  it('can change an open round, but not a closed one', async () => {
    const { editor } = await setup();
    const id = await readyRound(editor);
    await call('post', `/${id}/open`, editor);
    expect((await call('patch', `/${id}`, editor, { milestones: 'More' })).status).toBe(200);

    await call('post', `/${id}/close`, editor);
    const closed = await call('patch', `/${id}`, editor, { milestones: 'Again' });
    expect(closed.status).toBe(409);
    expect(closed.body.error.code).toBe('ROUND_CLOSED');
  });
});

describe('PUT /rounds/:id/fund-usage', () => {
  it('replaces the list and shows it in the round', async () => {
    const { editor } = await setup();
    const { id } = await create(editor);

    const first = await call('put', `/${id}/fund-usage`, editor, usage);
    expect(first.status).toBe(200);
    expect(first.body.data.fundUsage).toEqual(usage.items);

    const second = await call('put', `/${id}/fund-usage`, editor, {
      items: [{ category: 'OPERATIONS', pct: 100 }],
    });
    expect(second.body.data.fundUsage).toEqual([{ category: 'OPERATIONS', pct: 100 }]);
    expect(await prisma.fundUsage.count()).toBe(1);
    expect(await prisma.profileVersion.count({ where: { entityType: 'ROUND' } })).toBe(3);
  });

  it('must add up to exactly 100, with each category once', async () => {
    const { editor } = await setup();
    const { id } = await create(editor);
    const send = (items: object[]) => call('put', `/${id}/fund-usage`, editor, { items });

    const short = await send([{ category: 'PRODUCT', pct: 99.99 }]);
    expect(short.status).toBe(400);
    expect(short.body.error.details[0].message).toBe(
      'Use of funds must add up to exactly 100% (it adds up to 99.99%)',
    );
    expect(
      (
        await send([
          { category: 'PRODUCT', pct: 60 },
          { category: 'HIRING', pct: 50 },
        ])
      ).status,
    ).toBe(400);
    expect(
      (
        await send([
          { category: 'PRODUCT', pct: 50 },
          { category: 'PRODUCT', pct: 50 },
        ])
      ).status,
    ).toBe(400);
    expect((await send([])).status).toBe(400);
    expect((await send([{ category: 'LUNCH', pct: 100 }])).status).toBe(400);
    expect(
      (
        await send([
          { category: 'PRODUCT', pct: 0 },
          { category: 'HIRING', pct: 100 },
        ])
      ).status,
    ).toBe(400);
    expect(await prisma.fundUsage.count()).toBe(0);

    // fractions that add up are fine
    const thirds = await send([
      { category: 'PRODUCT', pct: 33.33 },
      { category: 'HIRING', pct: 33.33 },
      { category: 'OTHER', pct: 33.34 },
    ]);
    expect(thirds.status).toBe(200);
  });

  it('saves nothing when the same list is sent again, and is closed for a closed round', async () => {
    const { editor } = await setup();
    const id = await readyRound(editor);
    const versions = await prisma.profileVersion.count();
    await call('put', `/${id}/fund-usage`, editor, usage);
    expect(await prisma.profileVersion.count()).toBe(versions);

    await call('post', `/${id}/open`, editor);
    await call('post', `/${id}/close`, editor);
    const res = await call('put', `/${id}/fund-usage`, editor, usage);
    expect(res.body.error.code).toBe('ROUND_CLOSED');
  });

  it('is for editors of the own startup only', async () => {
    const { editor, viewer, stranger } = await setup();
    const { id } = await create(editor);

    const asViewer = await call('put', `/${id}/fund-usage`, viewer, usage);
    expect(asViewer.body.error.code).toBe('INSUFFICIENT_PERMISSION');
    expect((await call('put', `/${id}/fund-usage`, stranger, usage)).status).toBe(404); // a draft is invisible
    expect(await prisma.fundUsage.count()).toBe(0);
  });
});

describe('open and close', () => {
  it('opens a draft whose use of funds is complete, and sets the time', async () => {
    const { editor } = await setup();
    const { id } = await create(editor);

    const early = await call('post', `/${id}/open`, editor);
    expect(early.status).toBe(409);
    expect(early.body.error.code).toBe('FUND_USAGE_REQUIRED');

    await call('put', `/${id}/fund-usage`, editor, usage);
    const res = await call('post', `/${id}/open`, editor);
    expect(res.status).toBe(200);
    expect(res.body.data.status).toBe('OPEN');
    expect(res.body.data.openedAt).toBeTruthy();
    expect(await prisma.auditEvent.count({ where: { action: 'ROUND_OPENED' } })).toBe(1);

    const again = await call('post', `/${id}/open`, editor);
    expect(again.body.error.code).toBe('INVALID_STATUS');
  });

  it('allows one open round per startup: the second open is 409 until the first is closed', async () => {
    const { editor } = await setup();
    const first = await readyRound(editor);
    const second = await readyRound(editor);
    await call('post', `/${first}/open`, editor);

    const blocked = await call('post', `/${second}/open`, editor);
    expect(blocked.status).toBe(409);
    expect(blocked.body.error.code).toBe('ROUND_ALREADY_OPEN');
    expect((await prisma.fundingRound.findUniqueOrThrow({ where: { id: second } })).status).toBe(
      'DRAFT',
    );

    const closed = await call('post', `/${first}/close`, editor);
    expect(closed.body.data.status).toBe('CLOSED');
    expect(closed.body.data.closedAt).toBeTruthy();
    expect((await call('post', `/${second}/open`, editor)).status).toBe(200);
  });

  it('lets another startup open its own round at the same time', async () => {
    const mine = await setup();
    const other = await setup();
    const a = await readyRound(mine.editor);
    const b = await readyRound(other.editor);

    expect((await call('post', `/${a}/open`, mine.editor)).status).toBe(200);
    expect((await call('post', `/${b}/open`, other.editor)).status).toBe(200);
  });

  it('only moves forward: a draft cannot be closed and a closed round cannot be reopened', async () => {
    const { editor } = await setup();
    const id = await readyRound(editor);

    const draftClose = await call('post', `/${id}/close`, editor);
    expect(draftClose.status).toBe(409);
    expect(draftClose.body.error.code).toBe('INVALID_STATUS');

    await call('post', `/${id}/open`, editor);
    await call('post', `/${id}/close`, editor);
    expect((await call('post', `/${id}/open`, editor)).body.error.code).toBe('INVALID_STATUS');
    expect((await call('post', `/${id}/close`, editor)).body.error.code).toBe('INVALID_STATUS');
    expect(await prisma.auditEvent.count({ where: { action: 'ROUND_CLOSED' } })).toBe(1);
  });

  it('is for editors of the own startup only', async () => {
    const { editor, viewer, stranger, investor } = await setup();
    const id = await readyRound(editor);

    const asViewer = await call('post', `/${id}/open`, viewer);
    expect(asViewer.body.error.code).toBe('INSUFFICIENT_PERMISSION');
    expect((await call('post', `/${id}/open`, stranger)).status).toBe(404); // a draft is invisible
    expect((await call('post', `/${id}/open`, investor)).status).toBe(403); // wrong side: the role check comes first
    expect((await call('post', `/${id}/open`)).status).toBe(401);

    await call('post', `/${id}/open`, editor);
    const closeAsStranger = await call('post', `/${id}/close`, stranger);
    expect(closeAsStranger.body.error.code).toBe('FORBIDDEN');
    expect((await call('post', `/${id}/close`, viewer)).body.error.code).toBe(
      'INSUFFICIENT_PERMISSION',
    );
    expect((await prisma.fundingRound.findUniqueOrThrow({ where: { id } })).status).toBe('OPEN');
  });

  it('is backed by a database index, so a race cannot give two open rounds', async () => {
    const { editor } = await setup();
    const first = await readyRound(editor);
    const second = await readyRound(editor);
    await call('post', `/${first}/open`, editor);

    const error = await prisma.fundingRound
      .update({ where: { id: second }, data: { status: 'OPEN' } })
      .catch((e: unknown) => e);
    expect(error).toBeInstanceOf(Prisma.PrismaClientKnownRequestError);
    expect((error as Prisma.PrismaClientKnownRequestError).code).toBe('P2002');
  });
});

describe('GET /startups/:id/rounds', () => {
  const list = (orgId: string, auth?: string) => {
    const request = api().get(`/api/v1/startups/${orgId}/rounds`);
    return auth ? request.set('Authorization', auth) : request;
  };

  it('gives the own team every round including drafts, newest first', async () => {
    const { org, editor, viewer } = await setup();
    const draft = (await create(editor)).id;
    const open = await readyRound(editor);
    await call('post', `/${open}/open`, editor);
    const closed = await readyRound(editor);
    // the open round must be closed before another can be opened
    await call('post', `/${open}/close`, editor);
    await call('post', `/${closed}/open`, editor);
    await call('post', `/${closed}/close`, editor);

    for (const auth of [editor, viewer]) {
      const res = await list(org.id, auth);
      expect(res.status).toBe(200);
      expect(res.body.data.map((r: { id: string }) => r.id)).toEqual([closed, open, draft]);
      expect(res.body.data[0]).toMatchObject({ status: 'CLOSED', orgId: org.id });
      expect(res.body.data[0].disclaimer).toContain('does not handle money');
    }
  });

  it('gives everyone else only the open and closed rounds', async () => {
    const { org, editor, stranger, investor } = await setup();
    const draft = (await create(editor)).id;
    const open = await readyRound(editor);
    await call('post', `/${open}/open`, editor);
    const closed = await readyRound(editor);
    await call('post', `/${open}/close`, editor);
    await call('post', `/${closed}/open`, editor);

    for (const auth of [stranger, investor]) {
      const res = await list(org.id, auth);
      expect(res.status).toBe(200);
      const ids = res.body.data.map((r: { id: string }) => r.id);
      expect(ids).toEqual([closed, open]);
      expect(ids).not.toContain(draft);
    }
  });

  it('needs a login, is empty before the profile is saved, and only works for a startup org', async () => {
    const { org, editor, investor } = await setup();
    const fresh = await setupStartup(); // no basics saved
    const investorOrg = await createOrg('INVESTOR');

    expect((await list(org.id)).status).toBe(401);
    expect((await list(fresh.org.id, fresh.editor)).body.data).toEqual([]);
    expect((await list(investorOrg.org.id, editor)).status).toBe(404);
    expect((await list('not-a-uuid', investor)).status).toBe(404);
    expect((await list(org.id, editor)).body.data).toEqual([]);
  });
});

describe('fund usage decimals and deleted orgs', () => {
  it('allows at most 2 decimal places in a percentage', async () => {
    const { editor } = await setup();
    const { id } = await create(editor);
    const send = (items: object[]) => call('put', `/${id}/fund-usage`, editor, { items });

    const res = await send([
      { category: 'PRODUCT', pct: 50.005 },
      { category: 'HIRING', pct: 49.995 },
    ]);
    expect(res.status).toBe(400);
    expect(res.body.error.details[0].message).toBe('Use at most 2 decimal places');
    expect(
      (
        await send([
          { category: 'PRODUCT', pct: 99.999 },
          { category: 'HIRING', pct: 0.01 },
        ])
      ).status,
    ).toBe(400);
    expect(await prisma.fundUsage.count()).toBe(0);

    const ok = await send([
      { category: 'PRODUCT', pct: 50.05 },
      { category: 'HIRING', pct: 49.95 },
    ]);
    expect(ok.status).toBe(200);
  });

  it('answers 404 for a round whose org was deleted, like the list route', async () => {
    const { org, editor, stranger, investor } = await setup();
    const id = await readyRound(editor);
    await call('post', `/${id}/open`, editor);
    const list = (auth: string) =>
      api().get(`/api/v1/startups/${org.id}/rounds`).set('Authorization', auth);
    expect((await call('get', `/${id}`, stranger)).status).toBe(200);

    await prisma.organisation.update({ where: { id: org.id }, data: { deletedAt: new Date() } });

    for (const auth of [stranger, investor, editor]) {
      expect((await call('get', `/${id}`, auth)).status).toBe(404);
      expect((await list(auth)).status).toBe(404);
    }
    expect((await call('patch', `/${id}`, editor, { milestones: 'x' })).status).toBe(404);
    expect((await call('post', `/${id}/close`, editor)).status).toBe(404);
    expect((await call('put', `/${id}/fund-usage`, editor, usage)).status).toBe(404);
  });
});
