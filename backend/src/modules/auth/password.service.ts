import { AppError } from '../../lib/errors.js';
import { hashPassword, verifyPassword } from '../../lib/password.js';
import { prisma } from '../../lib/prisma.js';
import type { AuthUser } from '../../types/express.js';
import { recordAudit } from '../audit/audit.service.js';
import type { RequestContext } from './auth.types.js';
import { assertNotLocked, recordFailure } from './lockout.js';

// Changing the password from the settings page. The other devices are signed out, this one stays.
export async function changePassword(
  actor: AuthUser,
  input: { currentPassword: string; newPassword: string },
  ctx: RequestContext,
) {
  const user = await prisma.user.findUniqueOrThrow({ where: { id: actor.id } });
  // Wrong answers count toward the same lockout as login
  assertNotLocked(user);
  if (!(await verifyPassword(user.passwordHash, input.currentPassword))) {
    await recordFailure(user, 'wrong_password_on_password_change', ctx);
    throw new AppError(400, 'WRONG_PASSWORD', 'Your current password is not right');
  }

  const passwordHash = await hashPassword(input.newPassword);
  const now = new Date();
  const [, , ended] = await prisma.$transaction([
    prisma.user.update({ where: { id: user.id }, data: { passwordHash } }),
    // An old reset link must not be able to undo this change
    prisma.passwordReset.updateMany({
      where: { userId: user.id, usedAt: null },
      data: { usedAt: now },
    }),
    prisma.session.updateMany({
      where: { userId: user.id, familyId: { not: actor.familyId }, revokedAt: null },
      data: { revokedAt: now },
    }),
  ]);
  await recordAudit({
    actorUserId: user.id,
    action: 'AUTH_PASSWORD_CHANGED',
    entityType: 'user',
    entityId: user.id,
    ...ctx,
    details: { sessionsRevoked: ended.count },
  });
}
