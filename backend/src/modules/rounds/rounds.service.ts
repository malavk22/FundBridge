import type { FundingRound, FundUsage, Prisma } from '@prisma/client';
import { AppError } from '../../lib/errors.js';
import { lockRound } from '../../lib/lock.js';
import { prisma } from '../../lib/prisma.js';
import { assertOrgPermission } from '../../middleware/requireOrgPermission.js';
import type { AuthUser } from '../../types/express.js';
import { recordAudit } from '../audit/audit.service.js';
import type { RequestContext } from '../auth/auth.types.js';
import { refreshCompleteness } from '../startups/completeness.js';
import { getStartupOrg } from '../startups/startups.service.js';
import { diffFields } from '../startups/versions.js';
import { fundUsageCategories, type RoundInput } from './rounds.schema.js';

// docs/01-overview.md: shown on every round page
export const DISCLAIMER =
  'FundBridge is a discovery and collaboration platform only. It does not handle money, issue securities or give investment advice. Any investment happens privately between the parties.';

export const roundInclude = {
  startup: { select: { orgId: true, org: { select: { deletedAt: true } } } },
  fundUsages: { select: { category: true, pct: true } },
} satisfies Prisma.FundingRoundInclude;

export type RoundRow = FundingRound & {
  startup: { orgId: string; org: { deletedAt: Date | null } };
  fundUsages: Pick<FundUsage, 'category' | 'pct'>[];
};

const day = (date: Date | null) => (date ? date.toISOString().slice(0, 10) : null);

// What the page gets (money is turned into strings by the json replacer in app.ts)
export function shapeRound(round: RoundRow) {
  const order = (category: string) => fundUsageCategories.indexOf(category as never);
  return {
    id: round.id,
    orgId: round.startup.orgId,
    status: round.status,
    amountPaise: round.amountPaise,
    instrument: round.instrument,
    preMoneyPaise: round.preMoneyPaise,
    minTicketPaise: round.minTicketPaise,
    closeDate: day(round.closeDate),
    milestones: round.milestones,
    exitRoute: round.exitRoute,
    openedAt: round.openedAt,
    closedAt: round.closedAt,
    fundUsage: round.fundUsages
      .map((row) => ({ category: row.category, pct: Number(row.pct) }))
      .sort((a, b) => order(a.category) - order(b.category)),
    disclaimer: DISCLAIMER,
  };
}

// A round of a deleted org does not exist. A draft is private to the own team: for everyone else it does not exist.
export async function loadRound(db: Prisma.TransactionClient, user: AuthUser, id: string) {
  const round = await db.fundingRound.findUnique({ where: { id }, include: roundInclude });
  const hidden = round?.status === 'DRAFT' && user.orgId !== round.startup.orgId;
  if (!round || round.startup.org.deletedAt || hidden) {
    throw new AppError(404, 'NOT_FOUND', 'Round not found');
  }
  return round;
}

// The round must be in the user's own org, and the user must be allowed to edit
// The round is locked until the transaction ends, so two edits, or an edit and an open or close, run one after the other
export async function loadRoundForEdit(tx: Prisma.TransactionClient, user: AuthUser, id: string) {
  await lockRound(tx, id);
  const round = await loadRound(tx, user, id);
  assertOrgPermission(user, round.startup.orgId, 'EDITOR');
  return round;
}

export async function getRound(user: AuthUser, id: string) {
  return shapeRound(await loadRound(prisma, user, id));
}

// The rounds of one startup, newest first. The own team also gets its drafts.
export async function listRounds(user: AuthUser, orgId: string) {
  await getStartupOrg(orgId);
  const profile = await prisma.startupProfile.findUnique({ where: { orgId } });
  if (!profile) return [];

  const rounds = await prisma.fundingRound.findMany({
    where: { startupId: profile.id, ...(user.orgId === orgId ? {} : { status: { not: 'DRAFT' } }) },
    include: roundInclude,
    orderBy: { createdAt: 'desc' },
  });
  return rounds.map(shapeRound);
}

function badAmounts() {
  const message = 'Minimum ticket cannot be more than the round amount';
  return new AppError(400, 'VALIDATION_ERROR', message, [{ path: ['minTicketPaise'], message }]);
}

// After the save, so the audit chain (its own database role) never runs inside the data transaction
export function auditRound(
  user: AuthUser,
  round: RoundRow,
  action: string,
  ctx: RequestContext,
  details: Prisma.InputJsonObject = {},
) {
  return recordAudit({
    actorUserId: user.id,
    actorOrgId: round.startup.orgId,
    action,
    entityType: 'funding_round',
    entityId: round.id,
    ...ctx,
    details,
  });
}

export async function createRound(user: AuthUser, data: RoundInput, ctx: RequestContext) {
  if (!user.orgId) throw new AppError(403, 'FORBIDDEN', 'Create your organisation first');
  assertOrgPermission(user, user.orgId, 'EDITOR');
  const orgId = user.orgId;
  if (data.minTicketPaise > data.amountPaise) throw badAmounts();

  const round = await prisma.$transaction(async (tx) => {
    const profile = await tx.startupProfile.findUnique({ where: { orgId } });
    if (!profile) throw new AppError(409, 'PROFILE_NOT_STARTED', 'Fill in the basics first');

    const created = await tx.fundingRound.create({
      data: { ...data, startupId: profile.id },
      include: roundInclude,
    });
    await refreshCompleteness(tx, profile);
    await tx.profileVersion.create({
      data: {
        entityType: 'ROUND',
        entityId: created.id,
        changedBy: user.id,
        changes: diffFields(null, data),
      },
    });
    return created;
  });
  await auditRound(user, round, 'ROUND_CREATED', ctx);
  return shapeRound(round);
}

export async function updateRound(
  user: AuthUser,
  id: string,
  data: Record<string, unknown>,
  ctx: RequestContext,
) {
  const result = await prisma.$transaction(async (tx) => {
    const before = await loadRoundForEdit(tx, user, id);
    if (before.status === 'CLOSED') {
      throw new AppError(409, 'ROUND_CLOSED', 'A closed round cannot be changed');
    }
    const amount = (data.amountPaise as bigint | undefined) ?? before.amountPaise;
    const minTicket = (data.minTicketPaise as bigint | undefined) ?? before.minTicketPaise;
    if (minTicket > amount) throw badAmounts();

    const changes = diffFields(before, data);
    if (Object.keys(changes).length === 0) return { round: before, changes };

    const round = await tx.fundingRound.update({
      where: { id },
      data,
      include: roundInclude,
    });
    await tx.profileVersion.create({
      data: { entityType: 'ROUND', entityId: id, changedBy: user.id, changes },
    });
    return { round, changes };
  });

  if (Object.keys(result.changes).length > 0) {
    const fields = Object.keys(result.changes);
    await auditRound(user, result.round, 'ROUND_UPDATED', ctx, { fields });
  }
  return shapeRound(result.round);
}
