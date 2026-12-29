import type { UserRole } from '@prisma/client';
import type { RequestHandler } from 'express';
import { AppError } from '../lib/errors.js';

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
