import type { OrgPermission } from '@prisma/client';
import type { RequestHandler } from 'express';
import { AppError } from '../lib/errors.js';
import { uuidParam } from '../lib/params.js';

const rank: Record<OrgPermission, number> = { VIEWER: 1, EDITOR: 2, OWNER: 3 };

// Use after requireAuth, on routes with the org id in `:id`.
// The user must belong to that org and have at least the given permission.
export function requireOrgPermission(level: OrgPermission): RequestHandler {
  return (req, _res, next) => {
    if (!req.user) throw new AppError(401, 'UNAUTHENTICATED', 'Login required');
    const orgId = uuidParam(req.params.id);
    const { orgId: userOrgId, orgPermission } = req.user;

    if (!userOrgId || !orgPermission || userOrgId !== orgId) {
      throw new AppError(403, 'FORBIDDEN', 'You do not have access to this organisation');
    }
    if (rank[orgPermission] < rank[level]) {
      throw new AppError(403, 'INSUFFICIENT_PERMISSION', `This needs ${level} permission`);
    }
    next();
  };
}
