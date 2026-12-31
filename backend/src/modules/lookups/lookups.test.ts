import { beforeEach, describe, expect, it, vi } from 'vitest';
import { prisma } from '../../lib/prisma.js';
import { redis } from '../../lib/redis.js';
import { api, bearer, createUser, loginAs, resetDatabase } from '../../test/helpers.js';

// Small known lists, so the tests do not depend on the big seed
beforeEach(async () => {
  await resetDatabase();
  await prisma.sector.deleteMany({ where: { parentId: { not: null } } });
  await prisma.sector.deleteMany();
  await prisma.location.deleteMany();
  await prisma.docType.deleteMany();
  await prisma.stage.deleteMany();

  const fintech = await prisma.sector.create({ data: { name: 'Fintech' } });
  await prisma.sector.create({ data: { name: 'Payments', parentId: fintech.id } });
  await prisma.sector.create({ data: { name: 'Agritech' } });
  await prisma.stage.createMany({
    data: [
      { code: 'MVP', label: 'MVP', sortOrder: 2 },
      { code: 'IDEA', label: 'Idea', sortOrder: 1 },
    ],
  });
  await prisma.location.createMany({
    data: [
      { state: 'Maharashtra', city: 'Pune' },
      { state: 'Gujarat', city: 'Surat' },
      { state: 'Gujarat', city: 'Ahmedabad' },
    ],
  });
  await prisma.docType.createMany({
    data: [
      { code: 'PAN', label: 'PAN card' },
      { code: 'AUDITED_FS', label: 'Audited financial statements' },
    ],
  });
});

async function auth(role: 'FOUNDER_OWNER' | 'INVESTOR_OWNER' = 'FOUNDER_OWNER') {
  const { user } = await createUser({ role });
  return bearer((await loginAs(user.email)).accessToken);
}

describe('GET /lookups', () => {
  it('needs a login on every list', async () => {
    for (const name of ['sectors', 'stages', 'locations', 'doc-types']) {
      const res = await api().get(`/api/v1/lookups/${name}`);
      expect(res.status, name).toBe(401);
    }
  });

  it('lists sectors with their parent, sorted by name', async () => {
    const res = await api()
      .get('/api/v1/lookups/sectors')
      .set('Authorization', await auth());

    expect(res.status).toBe(200);
    expect(res.body.data.map((s: { name: string }) => s.name)).toEqual([
      'Agritech',
      'Fintech',
      'Payments',
    ]);
    const payments = res.body.data.find((s: { name: string }) => s.name === 'Payments');
    const fintech = res.body.data.find((s: { name: string }) => s.name === 'Fintech');
    expect(payments.parentId).toBe(fintech.id);
    expect(fintech.parentId).toBeNull();
  });

  it('lists stages in their order', async () => {
    const res = await api()
      .get('/api/v1/lookups/stages')
      .set('Authorization', await auth());

    expect(res.body.data.map((s: { code: string }) => s.code)).toEqual(['IDEA', 'MVP']);
    expect(res.body.data[0]).toMatchObject({ label: 'Idea', sortOrder: 1 });
  });

  it('lists locations by state, then city, for an investor too', async () => {
    const res = await api()
      .get('/api/v1/lookups/locations')
      .set('Authorization', await auth('INVESTOR_OWNER'));

    expect(res.body.data.map((l: { city: string }) => l.city)).toEqual([
      'Ahmedabad',
      'Surat',
      'Pune',
    ]);
  });

  it('lists document types by label', async () => {
    const res = await api()
      .get('/api/v1/lookups/doc-types')
      .set('Authorization', await auth());

    expect(res.body.data.map((d: { code: string }) => d.code)).toEqual(['AUDITED_FS', 'PAN']);
  });
});

describe('lookup cache', () => {
  it('answers the second request from Redis, not from the database', async () => {
    const token = await auth();
    await api().get('/api/v1/lookups/stages').set('Authorization', token);
    await prisma.stage.deleteMany();

    const res = await api().get('/api/v1/lookups/stages').set('Authorization', token);

    expect(res.body.data).toHaveLength(2);
  });

  it('still answers from the database when Redis fails', async () => {
    const token = await auth();
    vi.spyOn(redis, 'get').mockRejectedValueOnce(new Error('redis down'));
    vi.spyOn(redis, 'set').mockRejectedValueOnce(new Error('redis down'));

    const res = await api().get('/api/v1/lookups/stages').set('Authorization', token);

    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(2);
  });
});
