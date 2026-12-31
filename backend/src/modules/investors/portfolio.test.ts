import { beforeEach, describe, expect, it } from 'vitest';
import { prisma } from '../../lib/prisma.js';
import { api, resetDatabase } from '../../test/helpers.js';
import { putInvestor, setupInvestor } from '../../test/investorKit.js';
import { seedStartupLookups } from '../../test/startupKit.js';

let lookups: Awaited<ReturnType<typeof seedStartupLookups>>;

beforeEach(async () => {
  await resetDatabase();
  lookups = await seedStartupLookups();
});

type Verb = 'get' | 'post' | 'patch' | 'delete';
const call = (verb: Verb, orgId: string, path: string, auth?: string, body?: object) => {
  const request = api()[verb](`/api/v1/investors/${orgId}/${path}`);
  if (auth) request.set('Authorization', auth);
  return body ? request.send(body) : request;
};

const addProfile = (orgId: string, auth: string) =>
  putInvestor(orgId, '', auth, { investorType: 'VC_FUND' });

describe.each([
  {
    path: 'portfolio',
    create: { companyName: 'Krishi Grid', year: 2023, amountBand: 'CR_1_5' },
    patch: { status: 'ACQUIRED' },
    bad: { companyName: '' },
  },
  {
    path: 'exits',
    create: { kind: 'ACQUISITION', year: 2025, multiple: 3.456 },
    patch: { multiple: 4 },
    bad: { kind: 'MERGER' },
  },
])('/investors/:id/$path', ({ path, create, patch, bad }) => {
  // An exit needs a portfolio item, so the body for it is completed here
  async function bodyFor(orgId: string, auth: string) {
    if (path !== 'exits') return create;
    const item = await call('post', orgId, 'portfolio', auth, { companyName: 'Acme' });
    return { ...create, portfolioItemId: item.body.data.id };
  }

  async function setup() {
    const kit = await setupInvestor();
    await addProfile(kit.org.id, kit.editor);
    const body = await bodyFor(kit.org.id, kit.editor);
    return { ...kit, body };
  }

  it('needs a login', async () => {
    const { org } = await setupInvestor();

    expect((await call('get', org.id, path)).status).toBe(401);
    expect((await call('post', org.id, path, undefined, create)).status).toBe(401);
  });

  it('is empty before the profile is saved, and refuses new rows until then', async () => {
    const { org, editor } = await setupInvestor();

    expect((await call('get', org.id, path, editor)).body.data).toEqual([]);
    const unsaved = '3f6c3a52-0c1e-4d6c-9d3b-6f0f7c0e1a11';
    const body = path === 'exits' ? { ...create, portfolioItemId: unsaved } : create;
    const res = await call('post', org.id, path, editor, body);
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('PROFILE_NOT_STARTED');
  });

  it('creates, lists, edits and deletes a row, with a version and an audit event for each', async () => {
    const { org, editor, body } = await setup();
    const before = await prisma.profileVersion.count();
    const auditsBefore = await prisma.auditEvent.count({
      where: { action: 'INVESTOR_PROFILE_UPDATED' },
    });

    const created = await call('post', org.id, path, editor, body);
    expect(created.status).toBe(201);
    expect(created.body.data).not.toHaveProperty('investorId');
    expect(created.body.data).not.toHaveProperty('createdAt');
    const id = created.body.data.id;
    expect((await call('get', org.id, path, editor)).body.data).toHaveLength(1);

    const edited = await call('patch', org.id, `${path}/${id}`, editor, patch);
    expect(edited.status).toBe(200);
    expect(edited.body.data).toMatchObject(patch);

    expect((await call('delete', org.id, `${path}/${id}`, editor)).status).toBe(204);
    expect((await call('get', org.id, path, editor)).body.data).toEqual([]);

    const versions = await prisma.profileVersion.findMany({ orderBy: { createdAt: 'asc' } });
    const changes = versions.slice(before).map((v) => v.changes) as {
      list: string;
      action: string;
    }[];
    expect(changes.map((c) => [c.list, c.action])).toEqual([
      [path, 'CREATE'],
      [path, 'UPDATE'],
      [path, 'DELETE'],
    ]);
    const audits = await prisma.auditEvent.count({ where: { action: 'INVESTOR_PROFILE_UPDATED' } });
    expect(audits - auditsBefore).toBe(3);
  });

  it('lets a viewer read but not change, and keeps strangers out of the changes', async () => {
    const { org, editor, viewer, stranger, founder, body } = await setup();
    const id = (await call('post', org.id, path, editor, body)).body.data.id;

    expect((await call('get', org.id, path, viewer)).body.data).toHaveLength(1);
    for (const [verb, url, sent] of [
      ['post', path, body],
      ['patch', `${path}/${id}`, patch],
      ['delete', `${path}/${id}`, undefined],
    ] as const) {
      const asViewer = await call(verb, org.id, url, viewer, sent);
      expect(asViewer.body.error.code, `viewer ${verb}`).toBe('INSUFFICIENT_PERMISSION');
      for (const other of [stranger, founder]) {
        const res = await call(verb, org.id, url, other, sent);
        expect(res.body.error.code, `other ${verb}`).toBe('FORBIDDEN');
      }
    }
    expect((await call('get', org.id, path, editor)).body.data).toHaveLength(1);
  });

  it('never touches a row of another investor, even with the right id in your own address', async () => {
    const mine = await setup();
    const theirs = await setupInvestor();
    await addProfile(theirs.org.id, theirs.editor);
    const theirBody = await bodyFor(theirs.org.id, theirs.editor);
    const theirId = (await call('post', theirs.org.id, path, theirs.editor, theirBody)).body.data
      .id;

    const res = await call('patch', mine.org.id, `${path}/${theirId}`, mine.editor, patch);
    expect(res.status).toBe(404);
    expect((await call('delete', mine.org.id, `${path}/${theirId}`, mine.editor)).status).toBe(404);
    expect((await call('get', theirs.org.id, path, theirs.editor)).body.data).toHaveLength(1);
  });

  it('refuses a bad body, an unknown field and an empty edit', async () => {
    const { org, editor, body } = await setup();
    const id = (await call('post', org.id, path, editor, body)).body.data.id;

    expect((await call('post', org.id, path, editor, { ...body, ...bad })).status).toBe(400);
    expect((await call('post', org.id, path, editor, { ...body, investorId: 'x' })).status).toBe(
      400,
    );
    expect((await call('patch', org.id, `${path}/${id}`, editor, {})).status).toBe(400);
    expect((await call('patch', org.id, `${path}/${id}`, editor, bad)).status).toBe(400);
    expect((await call('patch', org.id, `${path}/not-a-uuid`, editor, patch)).status).toBe(404);
  });

  it('saves nothing for an edit that changes nothing', async () => {
    const { org, editor, body } = await setup();
    const id = (await call('post', org.id, path, editor, body)).body.data.id;
    await call('patch', org.id, `${path}/${id}`, editor, patch);
    const versions = await prisma.profileVersion.count();

    const again = await call('patch', org.id, `${path}/${id}`, editor, patch);
    expect(again.status).toBe(200);
    expect(await prisma.profileVersion.count()).toBe(versions);
  });
});

describe('portfolio', () => {
  it('hides private items from other people but not from the own team', async () => {
    const { org, editor, viewer, stranger, founder } = await setupInvestor();
    await addProfile(org.id, editor);
    await call('post', org.id, 'portfolio', editor, { companyName: 'Open Co', isPublic: true });
    await call('post', org.id, 'portfolio', editor, { companyName: 'Quiet Co', isPublic: false });
    // isPublic is true when it is left out
    await call('post', org.id, 'portfolio', editor, { companyName: 'Default Co' });

    const names = async (auth: string) =>
      ((await call('get', org.id, 'portfolio', auth)).body.data as { companyName: string }[])
        .map((row) => row.companyName)
        .sort();
    expect(await names(editor)).toEqual(['Default Co', 'Open Co', 'Quiet Co']);
    expect(await names(viewer)).toEqual(['Default Co', 'Open Co', 'Quiet Co']);
    expect(await names(stranger)).toEqual(['Default Co', 'Open Co']);
    expect(await names(founder)).toEqual(['Default Co', 'Open Co']);
  });

  it('stores the sector, stage, band and status, and checks the ids', async () => {
    const { org, editor } = await setupInvestor();
    await addProfile(org.id, editor);
    const unknown = '3f6c3a52-0c1e-4d6c-9d3b-6f0f7c0e1a11';

    const ok = await call('post', org.id, 'portfolio', editor, {
      companyName: 'Krishi Grid',
      sectorId: lookups.sectorId,
      stageAtEntryId: lookups.stageId,
      year: 2022,
      amountBand: 'L25_CR1',
      status: 'IPO',
      coInvestorsText: 'Blume, Accel',
    });
    expect(ok.body.data).toMatchObject({
      sectorId: lookups.sectorId,
      stageAtEntryId: lookups.stageId,
      amountBand: 'L25_CR1',
      status: 'IPO',
      isPublic: true,
    });
    const badSector = await call('post', org.id, 'portfolio', editor, {
      companyName: 'X',
      sectorId: unknown,
    });
    expect(badSector.status).toBe(400);
    const badStage = await call('patch', org.id, `portfolio/${ok.body.data.id}`, editor, {
      stageAtEntryId: unknown,
    });
    expect(badStage.status).toBe(400);
    expect(
      (await call('post', org.id, 'portfolio', editor, { companyName: 'X', year: 1900 })).status,
    ).toBe(400);
  });

  it('keeps its own settings when another field is edited', async () => {
    const { org, editor } = await setupInvestor();
    await addProfile(org.id, editor);
    const id = (
      await call('post', org.id, 'portfolio', editor, {
        companyName: 'Quiet Co',
        isPublic: false,
        status: 'ACQUIRED',
      })
    ).body.data.id;

    const res = await call('patch', org.id, `portfolio/${id}`, editor, { year: 2024 });
    expect(res.body.data).toMatchObject({ isPublic: false, status: 'ACQUIRED', year: 2024 });
  });

  it('gives the completeness 20 points with the first item and takes them back with the last', async () => {
    const { org, editor } = await setupInvestor();
    await addProfile(org.id, editor);
    const pct = async () =>
      Number(
        (await prisma.investorProfile.findUniqueOrThrow({ where: { orgId: org.id } }))
          .completenessPct,
      );
    expect(await pct()).toBe(6.25);

    const id = (await call('post', org.id, 'portfolio', editor, { companyName: 'Acme' })).body.data
      .id;
    expect(await pct()).toBe(26.25);
    await call('delete', org.id, `portfolio/${id}`, editor);
    expect(await pct()).toBe(6.25);
  });
});

describe('exits', () => {
  it('belong to a portfolio item of the same investor and cannot be moved', async () => {
    const { org, editor } = await setupInvestor();
    const other = await setupInvestor();
    await addProfile(org.id, editor);
    await addProfile(other.org.id, other.editor);
    const mine = (await call('post', org.id, 'portfolio', editor, { companyName: 'Mine' })).body
      .data.id;
    const theirs = (
      await call('post', other.org.id, 'portfolio', other.editor, { companyName: 'Theirs' })
    ).body.data.id;

    const wrong = await call('post', org.id, 'exits', editor, {
      portfolioItemId: theirs,
      kind: 'IPO',
    });
    expect(wrong.status).toBe(400);
    expect(wrong.body.error.details[0].path).toEqual(['portfolioItemId']);
    expect((await call('post', org.id, 'exits', editor, { kind: 'IPO' })).status).toBe(400);

    const exit = await call('post', org.id, 'exits', editor, {
      portfolioItemId: mine,
      kind: 'IPO',
    });
    expect(exit.status).toBe(201);
    const moved = await call('patch', org.id, `exits/${exit.body.data.id}`, editor, {
      portfolioItemId: theirs,
    });
    expect(moved.status).toBe(400);
  });

  it('are hidden from other people when their portfolio item is private, and go with the item', async () => {
    const { org, editor, stranger } = await setupInvestor();
    await addProfile(org.id, editor);
    const open = (await call('post', org.id, 'portfolio', editor, { companyName: 'Open' })).body
      .data.id;
    const quiet = (
      await call('post', org.id, 'portfolio', editor, { companyName: 'Quiet', isPublic: false })
    ).body.data.id;
    await call('post', org.id, 'exits', editor, {
      portfolioItemId: open,
      kind: 'IPO',
      multiple: 5,
    });
    await call('post', org.id, 'exits', editor, { portfolioItemId: quiet, kind: 'BUYBACK' });

    expect((await call('get', org.id, 'exits', editor)).body.data).toHaveLength(2);
    const seen = (await call('get', org.id, 'exits', stranger)).body.data;
    expect(seen).toHaveLength(1);
    expect(seen[0]).toMatchObject({ kind: 'IPO', multiple: 5 });

    await call('delete', org.id, `portfolio/${open}`, editor);
    expect(await prisma.exit.count()).toBe(1);
  });

  it('keep the multiple to two decimals, as a number', async () => {
    const { org, editor } = await setupInvestor();
    await addProfile(org.id, editor);
    const item = (await call('post', org.id, 'portfolio', editor, { companyName: 'A' })).body.data
      .id;

    const res = await call('post', org.id, 'exits', editor, {
      portfolioItemId: item,
      kind: 'SECONDARY',
      multiple: 3.456,
    });
    expect(res.body.data.multiple).toBe(3.46);
    expect(
      (
        await call('post', org.id, 'exits', editor, {
          portfolioItemId: item,
          kind: 'IPO',
          multiple: -1,
        })
      ).status,
    ).toBe(400);
  });
});
