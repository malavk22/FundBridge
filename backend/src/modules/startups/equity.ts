import type { Prisma } from '@prisma/client';
import { AppError } from '../../lib/errors.js';

// The equity of all founders together cannot be more than 100%.
// ignoreId is the founder being edited, so their old value is not counted twice.
export async function checkFounderEquity(
  tx: Prisma.TransactionClient,
  startupId: string,
  ignoreId: string | null,
  newPct: unknown,
) {
  if (typeof newPct !== 'number') return; // nothing sent, or cleared: the total cannot grow

  const others = await tx.founder.aggregate({
    where: { startupId, ...(ignoreId ? { id: { not: ignoreId } } : {}) },
    _sum: { equityPct: true },
  });
  const held = Number(others._sum.equityPct ?? 0);
  if (Math.round((held + newPct) * 100) / 100 <= 100) return;

  const message = `Founder equity cannot add up to more than 100% (the other founders already hold ${held}%)`;
  throw new AppError(400, 'VALIDATION_ERROR', message, [{ path: ['equityPct'], message }]);
}
