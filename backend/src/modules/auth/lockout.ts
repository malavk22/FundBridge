import type { User } from '@prisma/client';
import { AppError } from '../../lib/errors.js';
import { prisma } from '../../lib/prisma.js';
import { redis } from '../../lib/redis.js';
import { recordAudit } from '../audit/audit.service.js';
import type { RequestContext } from './auth.types.js';

const MAX_FAILURES = 5;
const WINDOW_SECONDS = 15 * 60;
const LOCK_MINUTES = 15;

const counterKey = (userId: string) => `login_fail:${userId}`;

// 5 failures within 15 minutes lock the account for 15 minutes.
// The counter lives in Redis so it expires by itself; the lock is stored in the database.
export function assertNotLocked(user: User) {
  if (user.lockedUntil && user.lockedUntil > new Date()) {
    const seconds = Math.ceil((user.lockedUntil.getTime() - Date.now()) / 1000);
    throw new AppError(429, 'ACCOUNT_LOCKED', 'Too many failed attempts. Try again later.', {
      retryAfterSeconds: seconds,
    });
  }
}

// Counts a wrong password or wrong second-factor code. "reason" goes into the audit log.
export async function recordFailure(user: User, reason: string, ctx: RequestContext) {
  const key = counterKey(user.id);
  const count = await redis.incr(key);
  if (count === 1) await redis.expire(key, WINDOW_SECONDS);

  await prisma.user.update({ where: { id: user.id }, data: { failedLoginCount: count } });
  await recordAudit({
    actorUserId: user.id,
    action: 'AUTH_LOGIN_FAILED',
    entityType: 'user',
    entityId: user.id,
    ...ctx,
    details: { reason, failures: count },
  });

  if (count >= MAX_FAILURES) {
    const lockedUntil = new Date(Date.now() + LOCK_MINUTES * 60 * 1000);
    await prisma.user.update({ where: { id: user.id }, data: { lockedUntil } });
    await redis.del(key);
    await recordAudit({
      actorUserId: user.id,
      action: 'AUTH_ACCOUNT_LOCKED',
      entityType: 'user',
      entityId: user.id,
      ...ctx,
      details: { lockedUntil: lockedUntil.toISOString() },
    });
  }
}

export function clearFailureCounter(userId: string) {
  return redis.del(counterKey(userId));
}
