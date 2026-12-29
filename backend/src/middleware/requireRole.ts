import type { UserRole } from '@prisma/client';
import type { RequestHandler } from 'express';
import { AppError } from '../lib/errors.js';

// The two roles on each side. A founder-side route lists both: the role only says which side
// the user is on, and the org permission (requireOrgPermission) decides what they may do.
export const FOUNDER_ROLES: UserRole[] = ['FOUNDER_OWNER', 'FOUNDER_MEMBER'];
export const INVESTOR_ROLES: UserRole[] = ['INVESTOR_OWNER', 'INVESTOR_ANALYST'];

// Use after requireAuth.
export function requireRole(roles: UserRole[]): RequestHandler {
  return (req, _res, next) => {
    if (!req.user) throw new AppError(401, 'UNAUTHENTICATED', 'Login required');
    if (!roles.includes(req.user.role)) {
      throw new AppError(403, 'FORBIDDEN', 'You do not have access to this');
    }
    next();
  };
}
