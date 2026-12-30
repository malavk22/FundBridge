// Creates a few demo accounts that are already email-verified, so you can log in straight away.
// Safe to run many times: an existing account keeps its row and gets the demo password again.
// Run with: npm run db:seed:demo. Refuses to run when NODE_ENV is production.
// Admin and verifier accounts are not here: they must use two-factor login, which needs a secret.
import { PrismaClient, type UserRole } from '@prisma/client';
import { pathToFileURL } from 'node:url';
import { CURRENT_TERMS_VERSION } from '../../src/modules/auth/auth.service.js';
import { hashPassword } from '../../src/lib/password.js';

// Same names and password as docs/09-seed-data.md
export const DEMO_PASSWORD = 'Demo@12345';

export const demoUsers: { email: string; fullName: string; role: UserRole }[] = [
  { email: 'founder@demo.fundbridge', fullName: 'Aarav Patel', role: 'FOUNDER_OWNER' },
  { email: 'investor@demo.fundbridge', fullName: 'Rohan Shah', role: 'INVESTOR_OWNER' },
  { email: 'fund@demo.fundbridge', fullName: 'Western Seed Fund', role: 'INVESTOR_OWNER' },
];

export async function seedDemoUsers(prisma: PrismaClient) {
  // These accounts share a public password, so they must never exist on a real server
  if (process.env.NODE_ENV === 'production') {
    throw new Error('The demo users seed does not run when NODE_ENV is production');
  }
  const passwordHash = await hashPassword(DEMO_PASSWORD);
  const now = new Date();
  for (const user of demoUsers) {
    await prisma.user.upsert({
      where: { email: user.email },
      update: {
        passwordHash,
        emailVerifiedAt: now,
        status: 'ACTIVE',
        failedLoginCount: 0,
        lockedUntil: null,
      },
      create: {
        ...user,
        passwordHash,
        emailVerifiedAt: now,
        termsAcceptedAt: now,
        termsVersion: CURRENT_TERMS_VERSION,
      },
    });
  }
}

const isMain = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;

if (isMain) {
  const prisma = new PrismaClient();
  try {
    await seedDemoUsers(prisma);
    console.log(`Demo users ready (password ${DEMO_PASSWORD}):`);
    for (const user of demoUsers) console.log(`  ${user.email}  (${user.role})`);
  } catch (error) {
    console.error('Seeding demo users failed:', error);
    process.exitCode = 1;
  } finally {
    await prisma.$disconnect();
  }
}
