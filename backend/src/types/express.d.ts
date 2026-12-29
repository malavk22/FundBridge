import type { OrgPermission, UserRole } from '@prisma/client';

export type AuthUser = {
  id: string;
  role: UserRole;
  orgId: string | null;
  orgPermission: OrgPermission | null;
  sessionId: string;
  familyId: string;
};

declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}
