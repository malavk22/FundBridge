import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { prisma } from '../../src/lib/prisma.js';
import { demoUsers, seedDemoUsers } from './demoUsers.seed.js';

const demoEmails = demoUsers.map((user) => user.email);
const demoCount = () => prisma.user.count({ where: { email: { in: demoEmails } } });

beforeEach(async () => {
  await prisma.user.deleteMany({ where: { email: { in: demoEmails } } });
});

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('demo users seed', () => {
  it('creates the verified demo accounts, and running it twice does not duplicate them', async () => {
    await seedDemoUsers(prisma);
    await seedDemoUsers(prisma);

    const users = await prisma.user.findMany({
      where: { email: { in: demoUsers.map((u) => u.email) } },
    });
    expect(users).toHaveLength(demoUsers.length);
    expect(users.every((user) => user.emailVerifiedAt !== null)).toBe(true);
  });

  it('refuses to run when NODE_ENV is production, and creates nothing', async () => {
    vi.stubEnv('NODE_ENV', 'production');

    await expect(seedDemoUsers(prisma)).rejects.toThrow(/production/);

    expect(await demoCount()).toBe(0);
  });
});
