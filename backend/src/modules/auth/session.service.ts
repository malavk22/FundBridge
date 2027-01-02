import type { User } from '@prisma/client';
import { randomUUID } from 'node:crypto';
import { AppError } from '../../lib/errors.js';
import { prisma } from '../../lib/prisma.js';
import { randomToken, sha256, signAccessToken } from '../../lib/tokens.js';
import { recordAudit } from '../audit/audit.service.js';
import { REFRESH_DAYS } from './auth.cookies.js';
import { sendReuseAlertEmail } from './auth.emails.js';
import type { RequestContext } from './auth.types.js';

// A refresh token that was swapped for a new one less than this many seconds ago may still be
// used once more. Two browser tabs refreshing at the same moment would otherwise look like theft.
export const REFRESH_GRACE_SECONDS = 20;

const invalidRefresh = () => new AppError(401, 'INVALID_REFRESH_TOKEN', 'Please log in again');

// Starts a session (one refresh token). "familyId" groups the tokens of one device:
// a new login starts a new family, a refresh keeps the family of the old token.
export async function createSession(
  user: User,
  ctx: RequestContext,
  familyId: string = randomUUID(),
) {
  const refreshToken = randomToken(64);
  const session = await prisma.session.create({
    data: {
      userId: user.id,
      refreshTokenHash: sha256(refreshToken),
      familyId,
      userAgent: ctx.userAgent,
      ip: ctx.ip,
      expiresAt: new Date(Date.now() + REFRESH_DAYS * 24 * 60 * 60 * 1000),
    },
  });

  const member = await prisma.orgMember.findUnique({ where: { userId: user.id } });
  const accessToken = signAccessToken({
    userId: user.id,
    role: user.role,
    orgId: member?.orgId ?? null,
    orgPermission: member?.permission ?? null,
    sessionId: session.id,
    familyId,
  });
  return { accessToken, refreshToken };
}

export async function refreshSession(refreshToken: string, ctx: RequestContext) {
  const session = await prisma.session.findUnique({
    where: { refreshTokenHash: sha256(refreshToken) },
    include: { user: true },
  });
  if (!session || session.expiresAt <= new Date()) throw invalidRefresh();
  if (session.user.status !== 'ACTIVE' || session.user.deletedAt) {
    throw new AppError(403, 'ACCOUNT_SUSPENDED', 'This account is not active');
  }

  if (!session.revokedAt) {
    // Only one of several simultaneous requests can win this update
    const won = await prisma.session.updateMany({
      where: { id: session.id, revokedAt: null },
      data: { revokedAt: new Date(), rotatedAt: new Date() },
    });
    if (won.count === 1) return createSession(session.user, ctx, session.familyId);

    const justRotated = await prisma.session.findUniqueOrThrow({ where: { id: session.id } });
    return handleUsedToken(justRotated, session.user, ctx);
  }

  return handleUsedToken(session, session.user, ctx);
}

// The token was already swapped for a new one (or revoked): either two tabs at once, or theft.
async function handleUsedToken(
  session: { id: string; familyId: string; rotatedAt: Date | null },
  user: User,
  ctx: RequestContext,
) {
  const now = new Date();
  const ageSeconds = session.rotatedAt
    ? (now.getTime() - session.rotatedAt.getTime()) / 1000
    : null;

  if (ageSeconds !== null && ageSeconds <= REFRESH_GRACE_SECONDS) {
    // Same device, a moment ago. Fine, unless the device logged out in between.
    const stillActive = await prisma.session.findFirst({
      where: { familyId: session.familyId, revokedAt: null, expiresAt: { gt: now } },
      select: { id: true },
    });
    if (!stillActive) throw invalidRefresh();
    return createSession(user, ctx, session.familyId);
  }

  // An old token came back: assume it was copied. End the whole device session.
  const ended = await prisma.session.updateMany({
    where: { familyId: session.familyId, revokedAt: null },
    data: { revokedAt: now },
  });
  if (ended.count > 0) {
    await recordAudit({
      actorUserId: user.id,
      action: 'AUTH_REFRESH_REUSE',
      entityType: 'session',
      entityId: session.id,
      ...ctx,
      details: { sessionsRevoked: ended.count },
    });
    await sendReuseAlertEmail(user.email);
  }
  throw invalidRefresh();
}

// Logs out this device (every refresh token in its family)
export async function logout(userId: string, familyId: string, ctx: RequestContext) {
  await prisma.session.updateMany({
    where: { userId, familyId, revokedAt: null },
    data: { revokedAt: new Date() },
  });
  await recordAudit({
    actorUserId: userId,
    action: 'AUTH_LOGOUT',
    entityType: 'user',
    entityId: userId,
    ...ctx,
  });
}

export async function logoutAll(userId: string, ctx: RequestContext) {
  const ended = await prisma.session.updateMany({
    where: { userId, revokedAt: null },
    data: { revokedAt: new Date() },
  });
  await recordAudit({
    actorUserId: userId,
    action: 'AUTH_LOGOUT_ALL',
    entityType: 'user',
    entityId: userId,
    ...ctx,
    details: { sessionsRevoked: ended.count },
  });
}

// One row per device. A device can have two live tokens for a few seconds after a grace-period
// refresh, so the newest one is shown.
export async function listSessions(userId: string, currentFamilyId: string) {
  const active = await prisma.session.findMany({
    where: { userId, revokedAt: null, expiresAt: { gt: new Date() } },
    orderBy: { createdAt: 'desc' },
  });
  const seen = new Set<string>();
  const devices = [];
  for (const session of active) {
    if (seen.has(session.familyId)) continue;
    seen.add(session.familyId);
    devices.push({
      id: session.id,
      userAgent: session.userAgent,
      ip: session.ip,
      lastActiveAt: session.createdAt,
      current: session.familyId === currentFamilyId,
    });
  }
  return devices;
}

// Signs out one device. The id may be of an older token of that device, so the family is ended.
export async function endSession(userId: string, sessionId: string, ctx: RequestContext) {
  const session = await prisma.session.findFirst({ where: { id: sessionId, userId } });
  if (!session) throw new AppError(404, 'NOT_FOUND', 'Session not found');
  await logout(userId, session.familyId, ctx);
}

// Signs out every device except the one that asks
export async function logoutOthers(userId: string, familyId: string, ctx: RequestContext) {
  const ended = await prisma.session.updateMany({
    where: { userId, familyId: { not: familyId }, revokedAt: null },
    data: { revokedAt: new Date() },
  });
  await recordAudit({
    actorUserId: userId,
    action: 'AUTH_LOGOUT_OTHERS',
    entityType: 'user',
    entityId: userId,
    ...ctx,
    details: { sessionsRevoked: ended.count },
  });
}
