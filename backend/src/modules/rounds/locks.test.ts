import { Prisma } from '@prisma/client';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { prisma } from '../../lib/prisma.js';
import { api, bearer, createOrg, createUser, loginAs, resetDatabase } from '../../test/helpers.js';
import { inviteTokenFromMail, lastMailTo } from '../../test/mailbox.js';
import { putSection, seedStartupLookups, setupStartup } from '../../test/startupKit.js';

// The real lock functions still run. They are wrapped so a test can see which row was locked.
vi.mock('../../lib/lock.js', async (importOriginal) => {
  const real = await importOriginal<typeof import('../../lib/lock.js')>();
  return {
    lockRound: vi.fn(real.lockRound),
    lockStartup: vi.fn(real.lockStartup),
    lockInvite: vi.fn(real.lockInvite),
  };
});
import { lockInvite, lockRound, lockStartup } from '../../lib/lock.js';

const round = {
  amountPaise: '5000000000',
  instrument: 'EQUITY',
  minTicketPaise: '100',
};
const usage = (items: [string, number][]) => ({
  items: items.map(([category, pct]) => ({ category, pct })),
});

beforeEach(async () => {
  await resetDatabase();
  vi.mocked(lockRound).mockClear();
  vi.mocked(lockStartup).mockClear();
});

async function setup() {
  const kit = await setupStartup();
  const basics = { legalName: 'Krishi Grid Labs Pvt Ltd', ...(await seedStartupLookups()) };
  await putSection(kit.org.id, 'basics', kit.editor, basics);
  const profile = await prisma.startupProfile.findUniqueOrThrow({ where: { orgId: kit.org.id } });
  return { ...kit, profileId: profile.id };
}

const send = (verb: 'post' | 'put' | 'patch', url: string, auth: string, body?: object) => {
  const request = api()[verb](`/api/v1${url}`).set('Authorization', auth);
  return body ? request.send(body) : request;
};

describe('row locks', () => {
  it('lock the round for every change to it: edit, use of funds, open and close', async () => {
    const { editor } = await setup();
    const { id } = (await send('post', '/rounds', editor, round)).body.data;
    const locked = (action: () => Promise<unknown>) => async () => {
      vi.mocked(lockRound).mockClear();
      await action();
      expect(vi.mocked(lockRound)).toHaveBeenCalledTimes(1);
      expect(vi.mocked(lockRound).mock.calls[0]?.[1]).toBe(id);
    };

    await locked(() => send('patch', `/rounds/${id}`, editor, { milestones: 'x' }))();
    await locked(() =>
      send('put', `/rounds/${id}/fund-usage`, editor, usage([['PRODUCT', 100]])),
    )();
    await locked(() => send('post', `/rounds/${id}/open`, editor))();
    await locked(() => send('post', `/rounds/${id}/close`, editor))();
  });

  it('lock the startup when a founder is added or edited', async () => {
    const { editor, profileId } = await setup();
    const url = (await prisma.startupProfile.findUniqueOrThrow({ where: { id: profileId } })).orgId;

    const added = await send('post', `/startups/${url}/founders`, editor, {
      fullName: 'Aarav',
      roleTitle: 'CEO',
      equityPct: 50,
    });
    expect(vi.mocked(lockStartup).mock.calls.map((call) => call[1])).toEqual([profileId]);

    vi.mocked(lockStartup).mockClear();
    await send('patch', `/startups/${url}/founders/${added.body.data.id}`, editor, {
      equityPct: 60,
    });
    expect(vi.mocked(lockStartup).mock.calls.map((call) => call[1])).toEqual([profileId]);
  });

  it('lock the invite when it is accepted', async () => {
    const { org, owner } = await createOrg('STARTUP');
    const { user } = await createUser({ role: 'FOUNDER_OWNER' });
    const ownerAuth = bearer((await loginAs(owner.email)).accessToken);
    const body = { email: user.email, permission: 'EDITOR' };
    const invite = await send('post', `/orgs/${org.id}/invites`, ownerAuth, body);

    const token = inviteTokenFromMail(lastMailTo(user.email));
    const userAuth = bearer((await loginAs(user.email)).accessToken);
    expect((await send('post', `/invites/${token}/accept`, userAuth)).status).toBe(200);
    expect(vi.mocked(lockInvite).mock.calls.map((call) => call[1])).toEqual([invite.body.data.id]);
  });
});

// With one test database connection the requests cannot overlap for real, so these tests check the
// rules still hold when requests are sent together. The lock tests above check that the lock is taken.
describe('requests at the same moment', () => {
  it('cannot push the founders past 100% equity together', async () => {
    const { org, editor } = await setup();
    const add = (name: string) =>
      send('post', `/startups/${org.id}/founders`, editor, {
        fullName: name,
        roleTitle: 'Founder',
        equityPct: 60,
      });

    const results = await Promise.all([add('Aarav'), add('Diya')]);
    expect(results.map((res) => res.status).sort()).toEqual([201, 400]);
    const total = await prisma.founder.aggregate({ _sum: { equityPct: true } });
    expect(Number(total._sum.equityPct)).toBe(60);
  });

  it('cannot leave the minimum ticket above the amount', async () => {
    const { editor } = await setup();
    const { id } = (
      await send('post', '/rounds', editor, {
        ...round,
        amountPaise: '5000',
        minTicketPaise: '100',
      })
    ).body.data;

    // each change is fine alone (200 >= 100, and 4000 <= 5000), but not both
    const results = await Promise.all([
      send('patch', `/rounds/${id}`, editor, { amountPaise: '200' }),
      send('patch', `/rounds/${id}`, editor, { minTicketPaise: '4000' }),
    ]);
    expect(results.map((res) => res.status).sort()).toEqual([200, 400]);
    const stored = await prisma.fundingRound.findUniqueOrThrow({ where: { id } });
    expect(stored.minTicketPaise <= stored.amountPaise).toBe(true);
  });

  it('keeps one whole use-of-funds list when two lists are saved together', async () => {
    const { editor } = await setup();
    const { id } = (await send('post', '/rounds', editor, round)).body.data;
    const a = usage([
      ['PRODUCT', 60],
      ['HIRING', 40],
    ]);
    const b = usage([
      ['MARKETING', 50],
      ['OPERATIONS', 30],
      ['CAPEX', 20],
    ]);

    const results = await Promise.all([
      send('put', `/rounds/${id}/fund-usage`, editor, a),
      send('put', `/rounds/${id}/fund-usage`, editor, b),
    ]);
    expect(results.map((res) => res.status)).toEqual([200, 200]);
    const rows = await prisma.fundUsage.findMany({ where: { roundId: id } });
    const stored = rows.map((row) => ({ category: row.category, pct: Number(row.pct) }));
    const sum = stored.reduce((total, row) => total + row.pct, 0);
    expect(sum).toBe(100);
    expect([2, 3]).toContain(stored.length);
  });
});

describe('fund_usage table', () => {
  it('has one row per category in a round, enforced by the database', async () => {
    const { editor } = await setup();
    const { id } = (await send('post', '/rounds', editor, round)).body.data;
    await prisma.fundUsage.create({ data: { roundId: id, category: 'PRODUCT', pct: 50 } });

    const error = await prisma.fundUsage
      .create({ data: { roundId: id, category: 'PRODUCT', pct: 50 } })
      .catch((e: unknown) => e);
    expect(error).toBeInstanceOf(Prisma.PrismaClientKnownRequestError);
    expect((error as Prisma.PrismaClientKnownRequestError).code).toBe('P2002');
    // the same category in another round is fine
    const other = (await send('post', '/rounds', editor, round)).body.data.id;
    await prisma.fundUsage.create({ data: { roundId: other, category: 'PRODUCT', pct: 50 } });
  });
});
