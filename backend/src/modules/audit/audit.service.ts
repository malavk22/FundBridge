import type { Prisma } from '@prisma/client';
import { auditPrisma } from '../../lib/auditPrisma.js';
import { computeAuditHash } from './audit.hash.js';

export type AuditInput = {
  actorUserId?: string | null;
  actorOrgId?: string | null;
  action: string;
  entityType?: string | null;
  entityId?: string | null;
  ip?: string | null;
  userAgent?: string | null;
  // Plain JSON only (no Date objects) so the hash can be recomputed from the database
  details?: Prisma.InputJsonValue;
};

// Runs inside a transaction that holds this lock, so two writers can never fork the chain.
// (Number is arbitrary; it only has to be the same everywhere.)
async function lockAuditChain(tx: Prisma.TransactionClient) {
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(727001)`;
}

export async function recordAudit(input: AuditInput) {
  await auditPrisma.$transaction(async (tx) => {
    await lockAuditChain(tx);

    const last = await tx.auditEvent.findFirst({ orderBy: { id: 'desc' }, select: { hash: true } });
    const prevHash = last?.hash ?? null;
    const occurredAt = new Date();
    const actorUserId = input.actorUserId ?? null;
    const entityType = input.entityType ?? null;
    const entityId = input.entityId ?? null;

    const hash = computeAuditHash({
      prevHash,
      occurredAt,
      actorUserId,
      action: input.action,
      entityType,
      entityId,
      details: input.details,
    });

    await tx.auditEvent.create({
      data: {
        occurredAt,
        actorUserId,
        actorOrgId: input.actorOrgId ?? null,
        action: input.action,
        entityType,
        entityId,
        ip: input.ip ?? null,
        userAgent: input.userAgent ?? null,
        details: input.details,
        prevHash,
        hash,
      },
    });
  });
}
