import type { OrgPermission } from '@prisma/client';
import type { RequestHandler } from 'express';
import { AppError } from '../lib/errors.js';
import { uuidParam } from '../lib/params.js';
import type { AuthUser } from '../types/express.js';

const rank: Record<OrgPermission, number> = { VIEWER: 1, EDITOR: 2, OWNER: 3 };

// The user must belong to this org and have at least the given permission.
// Also used by routes that only know a record (like a round) and find the org from it.
export function assertOrgPermission(user: AuthUser, orgId: string, level: OrgPermission) {
  if (!user.orgId || !user.orgPermission || user.orgId !== orgId) {
    throw new AppError(403, 'FORBIDDEN', 'You do not have access to this organisation');
  }
  if (rank[user.orgPermission] < rank[level]) {
    throw new AppError(403, 'INSUFFICIENT_PERMISSION', `This needs ${level} permission`);
  }
}

// Use after requireAuth, on routes with the org id in `:id`.
export function requireOrgPermission(level: OrgPermission): RequestHandler {
  return (req, _res, next) => {
    if (!req.user) throw new AppError(401, 'UNAUTHENTICATED', 'Login required');
    assertOrgPermission(req.user, uuidParam(req.params.id), level);
    next();
  };
}
