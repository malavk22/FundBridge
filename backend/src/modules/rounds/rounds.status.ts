import { Prisma } from '@prisma/client';
import { AppError } from '../../lib/errors.js';
import { prisma } from '../../lib/prisma.js';
import type { AuthUser } from '../../types/express.js';
import type { RequestContext } from '../auth/auth.types.js';
import { auditRound, loadRoundForEdit, roundInclude, shapeRound } from './rounds.service.js';

type Move = { from: 'DRAFT' | 'OPEN'; to: 'OPEN' | 'CLOSED'; stamp: 'openedAt' | 'closedAt' };

// DRAFT -> OPEN -> CLOSED, never back
async function moveRound(user: AuthUser, id: string, move: Move, ctx: RequestContext) {
  let round;
  try {
    round = await prisma.$transaction(async (tx) => {
      const before = await loadRoundForEdit(tx, user, id);
      if (before.status !== move.from) {
        const message = `Only a ${move.from.toLowerCase()} round can be moved to ${move.to.toLowerCase()}`;
        throw new AppError(409, 'INVALID_STATUS', message);
      }
      if (move.to === 'OPEN') await checkCanOpen(tx, before.id, before.startupId);

      const updated = await tx.fundingRound.update({
        where: { id },
        data: { status: move.to, [move.stamp]: new Date() },
        include: roundInclude,
      });
      const changes = { status: { from: move.from, to: move.to } };
      await tx.profileVersion.create({
        data: { entityType: 'ROUND', entityId: id, changedBy: user.id, changes },
      });
      return updated;
    });
  } catch (error) {
    // Two requests at the same moment: the database index "one OPEN round per startup" refuses the second
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      throw new AppError(409, 'ROUND_ALREADY_OPEN', 'You already have an open round');
    }
    throw error;
  }
  await auditRound(user, round, move.to === 'OPEN' ? 'ROUND_OPENED' : 'ROUND_CLOSED', ctx);
  return shapeRound(round);
}

// The use of funds must be filled in and add up to 100, and no other round of this startup may be open
async function checkCanOpen(tx: Prisma.TransactionClient, roundId: string, startupId: string) {
  const rows = await tx.fundUsage.findMany({ where: { roundId }, select: { pct: true } });
  const hundredths = rows.reduce((sum, row) => sum + Math.round(Number(row.pct) * 100), 0);
  if (hundredths !== 10000) {
    const message = 'Fill in the use of funds (it must add up to 100%) before opening the round';
    throw new AppError(409, 'FUND_USAGE_REQUIRED', message);
  }
  const open = await tx.fundingRound.findFirst({ where: { startupId, status: 'OPEN' } });
  if (open) throw new AppError(409, 'ROUND_ALREADY_OPEN', 'You already have an open round');
}

export const openRound = (user: AuthUser, id: string, ctx: RequestContext) =>
  moveRound(user, id, { from: 'DRAFT', to: 'OPEN', stamp: 'openedAt' }, ctx);

export const closeRound = (user: AuthUser, id: string, ctx: RequestContext) =>
  moveRound(user, id, { from: 'OPEN', to: 'CLOSED', stamp: 'closedAt' }, ctx);
