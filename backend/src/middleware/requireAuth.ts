import type { RequestHandler } from 'express';
import { AppError } from '../lib/errors.js';
import { prisma } from '../lib/prisma.js';
import { verifyAccessToken } from '../lib/tokens.js';

// Checks the JWT and then the database, so logout, "log out all devices" and suspension
// take effect at once. A token stays valid while any session of its device is still active.
export const requireAuth: RequestHandler = async (req, _res, next) => {
  const header = req.get('authorization');
  if (!header?.startsWith('Bearer ')) {
    throw new AppError(401, 'UNAUTHENTICATED', 'Login required');
  }

  let claims;
  try {
    claims = verifyAccessToken(header.slice('Bearer '.length));
  } catch {
    throw new AppError(401, 'INVALID_TOKEN', 'Invalid or expired token');
  }

  const session = await prisma.session.findFirst({
    where: {
      familyId: claims.familyId,
      userId: claims.userId,
      revokedAt: null,
      expiresAt: { gt: new Date() },
    },
    include: { user: { include: { orgMember: true } } },
  });
  if (!session) {
    throw new AppError(401, 'SESSION_ENDED', 'Session has ended, please log in again');
  }

  const user = session.user;
  if (user.status !== 'ACTIVE' || user.deletedAt) {
    throw new AppError(403, 'ACCOUNT_SUSPENDED', 'This account is not active');
  }

  req.user = {
    id: user.id,
    role: user.role,
    orgId: user.orgMember?.orgId ?? null,
    orgPermission: user.orgMember?.permission ?? null,
    sessionId: claims.sessionId,
    familyId: claims.familyId,
  };
  next();
};
