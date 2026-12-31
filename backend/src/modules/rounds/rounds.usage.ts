import type { FundUsageCategory } from '@prisma/client';
import { AppError } from '../../lib/errors.js';
import { prisma } from '../../lib/prisma.js';
import type { AuthUser } from '../../types/express.js';
import type { RequestContext } from '../auth/auth.types.js';
import { diffFields } from '../startups/versions.js';
import { fundUsageCategories } from './rounds.schema.js';
import { auditRound, loadRoundForEdit, roundInclude, shapeRound } from './rounds.service.js';

type Item = { category: FundUsageCategory; pct: number };

// Replaces the whole use-of-funds list. The 100% total was already checked by the schema.
export async function replaceFundUsage(
  user: AuthUser,
  id: string,
  items: Item[],
  ctx: RequestContext,
) {
  const result = await prisma.$transaction(async (tx) => {
    const before = await loadRoundForEdit(tx, user, id);
    if (before.status === 'CLOSED') {
      throw new AppError(409, 'ROUND_CLOSED', 'A closed round cannot be changed');
    }
    const asList = (rows: { category: string; pct: unknown }[]) =>
      fundUsageCategories.flatMap((category) => {
        const row = rows.find((candidate) => candidate.category === category);
        return row ? [{ category, pct: Number(row.pct) }] : [];
      });
    const changes = diffFields(
      { fundUsage: asList(before.fundUsages) },
      { fundUsage: asList(items) },
    );
    if (Object.keys(changes).length === 0) return { round: before, changes };

    await tx.fundUsage.deleteMany({ where: { roundId: id } });
    await tx.fundUsage.createMany({ data: items.map((item) => ({ ...item, roundId: id })) });
    await tx.profileVersion.create({
      data: { entityType: 'ROUND', entityId: id, changedBy: user.id, changes },
    });
    const round = await tx.fundingRound.findUniqueOrThrow({ where: { id }, include: roundInclude });
    return { round, changes };
  });

  if (Object.keys(result.changes).length > 0) {
    await auditRound(user, result.round, 'ROUND_UPDATED', ctx, { fields: ['fundUsage'] });
  }
  return shapeRound(result.round);
}
