import type { Request } from 'express';
import { AppError } from './errors.js';

// requireAuth has already run on routes that use this
export function currentUser(req: Request) {
  if (!req.user) throw new AppError(401, 'UNAUTHENTICATED', 'Login required');
  return req.user;
}
