import { PrismaClient } from '@prisma/client';
import { env } from '../config/env.js';
import { prisma } from './prisma.js';

// The audit log is written through its own database role (INSERT + SELECT only).
// When both URLs are the same (tests), the normal client is reused.
export const auditPrisma =
  env.DATABASE_AUDIT_URL === env.DATABASE_URL
    ? prisma
    : new PrismaClient({ datasourceUrl: env.DATABASE_AUDIT_URL });
