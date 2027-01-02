import { AppError } from '../../lib/errors.js';
import { hashPassword } from '../../lib/password.js';
import { prisma } from '../../lib/prisma.js';
import { randomToken, sha256 } from '../../lib/tokens.js';
import { recordAudit } from '../audit/audit.service.js';
import { sendPasswordResetEmail } from './auth.emails.js';
import type { RequestContext } from './auth.types.js';

const RESET_MINUTES = 30;

// Always looks the same from outside, so it cannot be used to find out who has an account
export async function requestPasswordReset(email: string, ctx: RequestContext) {
  const user = await prisma.user.findFirst({ where: { email, deletedAt: null } });
  if (!user) return;

  // Only the newest link works
  await prisma.passwordReset.updateMany({
    where: { userId: user.id, usedAt: null },
    data: { usedAt: new Date() },
  });

  const token = randomToken(32);
  await prisma.passwordReset.create({
    data: {
      userId: user.id,
      tokenHash: sha256(token),
      expiresAt: new Date(Date.now() + RESET_MINUTES * 60 * 1000),
    },
  });
  await sendPasswordResetEmail(user.email, token);
  await recordAudit({
    actorUserId: user.id,
    action: 'AUTH_PASSWORD_RESET_REQUESTED',
    entityType: 'user',
    entityId: user.id,
    ...ctx,
  });
}

export async function resetPassword(token: string, newPassword: string, ctx: RequestContext) {
  const invalid = () =>
    new AppError(400, 'INVALID_TOKEN', 'This reset link is invalid or has expired');

  const reset = await prisma.passwordReset.findUnique({ where: { tokenHash: sha256(token) } });
  if (!reset || reset.usedAt || reset.expiresAt <= new Date()) throw invalid();

  // Single use: only one request can mark it used
  const used = await prisma.passwordReset.updateMany({
    where: { id: reset.id, usedAt: null },
    data: { usedAt: new Date() },
  });
  if (used.count !== 1) throw invalid();

  const passwordHash = await hashPassword(newPassword);
  const now = new Date();
  const [, , ended] = await prisma.$transaction([
    prisma.user.update({ where: { id: reset.userId }, data: { passwordHash } }),
    // Any other link that is still unused stops working too
    prisma.passwordReset.updateMany({
      where: { userId: reset.userId, usedAt: null },
      data: { usedAt: now },
    }),
    // Whoever had the old password is signed out everywhere
    prisma.session.updateMany({
      where: { userId: reset.userId, revokedAt: null },
      data: { revokedAt: now },
    }),
  ]);
  await recordAudit({
    actorUserId: reset.userId,
    action: 'AUTH_PASSWORD_RESET',
    entityType: 'user',
    entityId: reset.userId,
    ...ctx,
    details: { sessionsRevoked: ended.count },
  });
}
