import { beforeEach, describe, expect, it } from 'vitest';
import { prisma } from '../../lib/prisma.js';
import { createUser, resetDatabase } from '../../test/helpers.js';

beforeEach(resetDatabase);

// Phone verification was dropped (docs/06-security.md). The migration removes its leftovers.
describe('phone verification is gone from the database', () => {
  it('has no phone_verified_at column, but keeps phone as a plain contact number', async () => {
    const columns = await prisma.$queryRaw<{ column_name: string }[]>`
      SELECT column_name FROM information_schema.columns WHERE table_name = 'users'`;
    const names = columns.map((column) => column.column_name);

    expect(names).not.toContain('phone_verified_at');
    expect(names).toContain('phone');
  });

  it('refuses a PHONE_VERIFY code', async () => {
    const { user } = await createUser();

    await expect(
      prisma.$executeRaw`
        INSERT INTO "otp_codes" ("id", "user_id", "purpose", "code_hash", "expires_at")
        VALUES (gen_random_uuid(), ${user.id}::uuid, 'PHONE_VERIFY', 'x', now())`,
    ).rejects.toThrow();
  });

  it('still accepts the two real purposes', async () => {
    const { user } = await createUser();

    for (const purpose of ['EMAIL_VERIFY', 'LOGIN'] as const) {
      await prisma.otpCode.create({
        data: { userId: user.id, purpose, codeHash: 'x', expiresAt: new Date() },
      });
    }

    expect(await prisma.otpCode.count({ where: { userId: user.id } })).toBe(2);
  });
});
