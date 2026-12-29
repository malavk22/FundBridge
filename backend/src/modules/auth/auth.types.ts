import type { User } from '@prisma/client';
import type { Request } from 'express';

// Who is calling: stored on audit events and sessions
export type RequestContext = { ip: string | null; userAgent: string | null };

export function contextFrom(req: Request): RequestContext {
  return { ip: req.ip ?? null, userAgent: req.get('user-agent') ?? null };
}

// The user fields that are safe to send to the browser
export function publicUser(user: User) {
  return {
    id: user.id,
    email: user.email,
    fullName: user.fullName,
    role: user.role,
    totpEnabled: user.totpEnabled,
  };
}
