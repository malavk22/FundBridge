import type { Prisma, StartupProfile } from '@prisma/client';

// docs/07-scoring.md section 3. Each section's weight is split equally over its fields.
// Sections made of rows (team, financials, round) get their full weight once one row exists.
// Traction needs 3 months of metrics.
const WEIGHTS = {
  basics: 20,
  team: 20,
  product: 15,
  market: 10,
  traction: 15,
  financials: 10,
  round: 10,
};

const BASICS_FIELDS = [
  'legalName',
  'entityType',
  'foundedYear',
  'tagline',
  'description',
  'sectorId',
  'businessType',
  'stageId',
  'locationId',
  'teamSize',
] as const;

const PRODUCT_FIELDS = [
  'problem',
  'solution',
  'uniqueValue',
  'revenueModel',
  'pricing',
  'targetCustomer',
  'gtmPlan',
] as const;

const MARKET_FIELDS = ['tamPaise', 'samPaise', 'somPaise', 'marketSources', 'competitors'] as const;

export type RowCounts = {
  founders: number;
  metricMonths: number;
  financials: number;
  rounds: number;
};

function filledShare(profile: StartupProfile, fields: readonly (keyof StartupProfile)[]) {
  const filled = fields.filter((field) => {
    const value = profile[field];
    return value !== null && value !== undefined && value !== '';
  });
  return filled.length / fields.length;
}

// How much of each section is filled, from 0 to 1. Row sections are 0 or 1.
// Achievements, risks and privacy are not part of the score (docs/07-scoring.md), so they are not here.
export function sectionShares(profile: StartupProfile, counts: RowCounts) {
  return {
    basics: filledShare(profile, BASICS_FIELDS),
    team: counts.founders >= 1 ? 1 : 0,
    product: filledShare(profile, PRODUCT_FIELDS),
    market: filledShare(profile, MARKET_FIELDS),
    traction: counts.metricMonths >= 3 ? 1 : 0,
    financials: counts.financials >= 1 ? 1 : 0,
    round: counts.rounds >= 1 ? 1 : 0,
  };
}

// 0 to 100, two decimals
export function startupCompleteness(profile: StartupProfile, counts: RowCounts) {
  const shares = sectionShares(profile, counts);
  const total = (Object.keys(WEIGHTS) as (keyof typeof WEIGHTS)[]).reduce(
    (sum, section) => sum + WEIGHTS[section] * shares[section],
    0,
  );
  return Math.round(total * 100) / 100;
}

// After a row was added or removed in another table: work the percentage out again and store it
export async function refreshCompleteness(tx: Prisma.TransactionClient, profile: StartupProfile) {
  const pct = startupCompleteness(profile, await loadRowCounts(tx, profile.id));
  if (pct === Number(profile.completenessPct)) return;
  await tx.startupProfile.update({ where: { id: profile.id }, data: { completenessPct: pct } });
}

export async function loadRowCounts(
  tx: Prisma.TransactionClient,
  startupId: string,
): Promise<RowCounts> {
  const where = { startupId };
  const [founders, metricMonths, financials, rounds] = await Promise.all([
    tx.founder.count({ where }),
    tx.metricSnapshot.count({ where }),
    tx.financialStatement.count({ where }),
    tx.fundingRound.count({ where }),
  ]);
  return { founders, metricMonths, financials, rounds };
}
