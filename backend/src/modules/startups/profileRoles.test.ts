import type { UserRole } from '@prisma/client';
import { beforeEach, describe, expect, it } from 'vitest';
import { prisma } from '../../lib/prisma.js';
import { api, createOrg, createUser, resetDatabase } from '../../test/helpers.js';
import { putInvestor, setupInvestor } from '../../test/investorKit.js';
import { putSection, seedStartupLookups, setupStartup, tokenFor } from '../../test/startupKit.js';

// The role says which side a user is on. These tests give a user the right org permission but
// the wrong side, so only the role check can stop them (the ownership check passes).

let basics: object;
const round = { amountPaise: '5000000000', instrument: 'EQUITY', minTicketPaise: '250000000' };

beforeEach(async () => {
  await resetDatabase();
  basics = { legalName: 'Krishi Grid Labs Pvt Ltd', ...(await seedStartupLookups()) };
});

// A user with the given role who is OWNER of the given org
async function ownerWithRole(orgId: string, role: UserRole) {
  const { user } = await createUser({ role });
  await prisma.orgMember.create({ data: { orgId, userId: user.id, permission: 'OWNER' } });
  return tokenFor(user.email);
}

// Gives an existing user another role. The role is read from the database on every request, so a
// token from before the change keeps working (a real admin login would need 2FA first).
async function setRole(email: string, role: UserRole) {
  await prisma.user.update({ where: { email }, data: { role } });
}

const send = (
  verb: 'get' | 'post' | 'put' | 'patch' | 'delete',
  url: string,
  auth: string,
  body?: object,
) => {
  const request = api()[verb](`/api/v1${url}`).set('Authorization', auth);
  return body ? request.send(body) : request;
};

describe('startup profile routes', () => {
  it('can only be changed by a founder-side user, even one with OWNER permission', async () => {
    const { org, editor } = await setupStartup();
    await putSection(org.id, 'basics', editor, basics);
    const founder = (
      await send('post', `/startups/${org.id}/founders`, editor, {
        fullName: 'Aarav',
        roleTitle: 'CEO',
      })
    ).body.data.id;
    const investorSide = await ownerWithRole(org.id, 'INVESTOR_OWNER');
    const base = `/startups/${org.id}`;

    const attempts: [Parameters<typeof send>[0], string, object?][] = [
      ['put', `${base}/basics`, { ...basics, legalName: 'Hacked Ltd' }],
      ['put', `${base}/product`, { problem: 'x' }],
      ['put', `${base}/market`, {}],
      [
        'put',
        `${base}/privacy`,
        {
          privacyBasics: 'PUBLIC',
          privacyTeam: 'PUBLIC',
          privacyTraction: 'PUBLIC',
          privacyFinancials: 'CONNECTIONS_ONLY',
        },
      ],
      ['post', `${base}/founders`, { fullName: 'Intruder', roleTitle: 'CEO' }],
      ['patch', `${base}/founders/${founder}`, { roleTitle: 'CTO' }],
      ['delete', `${base}/founders/${founder}`],
      ['get', `${base}/versions`],
    ];
    for (const [verb, url, body] of attempts) {
      const res = await send(verb, url, investorSide, body);
      expect(res.status, `${verb} ${url}`).toBe(403);
      expect(res.body.error.code, `${verb} ${url}`).toBe('FORBIDDEN');
    }
    const profile = await prisma.startupProfile.findUniqueOrThrow({ where: { orgId: org.id } });
    expect(profile.legalName).toBe('Krishi Grid Labs Pvt Ltd');
    expect(await prisma.founder.count()).toBe(1);
  });

  it('can be read by both sides, and not by admins or verifiers', async () => {
    const { org, editor, stranger } = await setupStartup();
    await putSection(org.id, 'basics', editor, basics);
    const investor = await setupInvestor();
    const startupRound = (await send('post', '/rounds', editor, round)).body.data.id;
    const reads = [`/startups/${org.id}`, `/startups/${org.id}/rounds`];

    for (const auth of [stranger, investor.owner]) {
      for (const url of reads) expect((await send('get', url, auth)).status, url).toBe(200);
    }
    const strangerEmail = (
      await prisma.user.findFirstOrThrow({
        where: { role: 'FOUNDER_OWNER', orgMember: { orgId: { not: org.id } } },
      })
    ).email;
    const auth = await tokenFor(strangerEmail);
    for (const role of ['ADMIN', 'VERIFIER'] as const) {
      await setRole(strangerEmail, role);
      const urls = [...reads, `/startups/${org.id}/founders`, `/rounds/${startupRound}`];
      for (const url of urls) {
        expect((await send('get', url, auth)).status, `${role} ${url}`).toBe(403);
      }
    }
  });
});

describe('investor routes', () => {
  it('can only be changed by an investor-side user, even one with OWNER permission', async () => {
    const { org, editor } = await setupInvestor();
    await putInvestor(org.id, '', editor, { investorType: 'ANGEL', thesis: 'Original' });
    const item = (
      await send('post', `/investors/${org.id}/portfolio`, editor, { companyName: 'Acme' })
    ).body.data.id;
    const exit = (
      await send('post', `/investors/${org.id}/exits`, editor, {
        portfolioItemId: item,
        kind: 'IPO',
      })
    ).body.data.id;
    const founderSide = await ownerWithRole(org.id, 'FOUNDER_OWNER');
    const base = `/investors/${org.id}`;

    const attempts: [Parameters<typeof send>[0], string, object?][] = [
      ['put', base, { investorType: 'VC_FUND', thesis: 'Hacked' }],
      ['put', `${base}/preferences`, { preferences: [] }],
      ['post', `${base}/portfolio`, { companyName: 'Intruder' }],
      ['patch', `${base}/portfolio/${item}`, { companyName: 'Hacked' }],
      ['delete', `${base}/portfolio/${item}`],
      ['post', `${base}/exits`, { portfolioItemId: item, kind: 'BUYBACK' }],
      ['patch', `${base}/exits/${exit}`, { kind: 'BUYBACK' }],
      ['delete', `${base}/exits/${exit}`],
    ];
    for (const [verb, url, body] of attempts) {
      const res = await send(verb, url, founderSide, body);
      expect(res.status, `${verb} ${url}`).toBe(403);
      expect(res.body.error.code, `${verb} ${url}`).toBe('FORBIDDEN');
    }
    const profile = await prisma.investorProfile.findUniqueOrThrow({ where: { orgId: org.id } });
    expect(profile.thesis).toBe('Original');
    expect(await prisma.portfolioItem.count()).toBe(1);
    expect(await prisma.exit.count()).toBe(1);
  });

  it('can be read by both sides, and not by admins or verifiers', async () => {
    const { org, editor, founder } = await setupInvestor();
    await putInvestor(org.id, '', editor, { investorType: 'ANGEL' });
    const reads = [
      `/investors/${org.id}`,
      `/investors/${org.id}/portfolio`,
      `/investors/${org.id}/exits`,
    ];

    for (const auth of [founder, editor]) {
      for (const url of reads) expect((await send('get', url, auth)).status, url).toBe(200);
    }
    const other = await createOrg('STARTUP');
    const auth = await tokenFor(other.owner.email);
    for (const role of ['ADMIN', 'VERIFIER'] as const) {
      await setRole(other.owner.email, role);
      for (const url of reads)
        expect((await send('get', url, auth)).status, `${role} ${url}`).toBe(403);
    }
  });
});

describe('round routes', () => {
  it('can only be changed by a founder-side user, even one with OWNER permission', async () => {
    const { org, editor } = await setupStartup();
    await putSection(org.id, 'basics', editor, basics);
    const id = (await send('post', '/rounds', editor, round)).body.data.id;
    await send('put', `/rounds/${id}/fund-usage`, editor, {
      items: [{ category: 'PRODUCT', pct: 100 }],
    });
    await send('post', `/rounds/${id}/open`, editor); // open, so the investor side can see it
    const investorSide = await ownerWithRole(org.id, 'INVESTOR_OWNER');

    const attempts: [Parameters<typeof send>[0], string, object?][] = [
      ['post', '/rounds', round],
      ['patch', `/rounds/${id}`, { milestones: 'Hacked' }],
      ['put', `/rounds/${id}/fund-usage`, { items: [{ category: 'HIRING', pct: 100 }] }],
      ['post', `/rounds/${id}/close`],
    ];
    for (const [verb, url, body] of attempts) {
      const res = await send(verb, url, investorSide, body);
      expect(res.status, `${verb} ${url}`).toBe(403);
      expect(res.body.error.code, `${verb} ${url}`).toBe('FORBIDDEN');
    }
    expect((await send('get', `/rounds/${id}`, investorSide)).status).toBe(200);
    const stored = await prisma.fundingRound.findUniqueOrThrow({ where: { id } });
    expect(stored.status).toBe('OPEN');
    expect(stored.milestones).toBeNull();
    expect(await prisma.fundingRound.count()).toBe(1);
  });

  it('cannot open a draft for an investor-side user', async () => {
    const { org, editor } = await setupStartup();
    await putSection(org.id, 'basics', editor, basics);
    const id = (await send('post', '/rounds', editor, round)).body.data.id;
    const investorSide = await ownerWithRole(org.id, 'INVESTOR_OWNER');

    const res = await send('post', `/rounds/${id}/open`, investorSide);
    expect(res.body.error.code).toBe('FORBIDDEN');
    expect((await prisma.fundingRound.findUniqueOrThrow({ where: { id } })).status).toBe('DRAFT');
  });
});
