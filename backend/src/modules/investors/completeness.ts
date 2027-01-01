import type { InvestorProfile, Prisma } from '@prisma/client';

// docs/07-scoring.md section 3. Each section's weight is split equally over its parts.
// A part is a field that is filled, or a row-based fact (see the counts).
const WEIGHTS = { basics: 25, thesis: 25, ticket: 20, portfolio: 20, process: 10 };

const TICKET_FIELDS = [
  'ticketMinPaise',
  'ticketMaxPaise',
  'typicalChequePaise',
  'yearlyBudgetBand',
  'dealsPerYear',
] as const;

const PROCESS_FIELDS = [
  'boardSeat',
  'followOnPolicy',
  'decisionProcess',
  'typicalTimelineDays',
  'docsUsuallyNeeded',
  'typicalTerms',
] as const;

export type Counts = { sectorPrefs: number; stagePrefs: number; portfolio: number };

const filled = (value: unknown) => value !== null && value !== undefined && value !== '';

function share(parts: boolean[]) {
  return parts.filter(Boolean).length / parts.length;
}

// How much of each section is filled, from 0 to 1. The edit page shows it as ticks.
// Exits are not part of the score (docs/07-scoring.md), so they are not here.
export function sectionShares(profile: InvestorProfile, counts: Counts) {
  const basics = share([
    true, // the investor type is required, so it is always filled
    filled(profile.yearsInvesting),
    profile.expertise.length > 0,
    filled(profile.sebiRegNumber) || profile.isAccredited,
  ]);
  const thesis = share([
    filled(profile.thesis),
    filled(profile.mustHaves),
    counts.sectorPrefs >= 1,
    counts.stagePrefs >= 1,
  ]);
  const ticket = share(TICKET_FIELDS.map((field) => filled(profile[field])));
  const process = share(PROCESS_FIELDS.map((field) => filled(profile[field])));
  return { basics, thesis, ticket, portfolio: counts.portfolio >= 1 ? 1 : 0, process };
}

// 0 to 100, two decimals
export function investorCompleteness(profile: InvestorProfile, counts: Counts) {
  const shares = sectionShares(profile, counts);
  const total = (Object.keys(WEIGHTS) as (keyof typeof WEIGHTS)[]).reduce(
    (sum, section) => sum + WEIGHTS[section] * shares[section],
    0,
  );
  return Math.round(total * 100) / 100;
}

export async function loadCounts(
  tx: Prisma.TransactionClient,
  investorId: string,
): Promise<Counts> {
  const [sectorPrefs, stagePrefs, portfolio] = await Promise.all([
    tx.investorPreference.count({ where: { investorId, kind: 'SECTOR' } }),
    tx.investorPreference.count({ where: { investorId, kind: 'STAGE' } }),
    tx.portfolioItem.count({ where: { investorId } }),
  ]);
  return { sectorPrefs, stagePrefs, portfolio };
}

// After a row changed in another table: work the percentage out again and store it
export async function refreshCompleteness(tx: Prisma.TransactionClient, profile: InvestorProfile) {
  const pct = investorCompleteness(profile, await loadCounts(tx, profile.id));
  if (pct === Number(profile.completenessPct)) return;
  await tx.investorProfile.update({ where: { id: profile.id }, data: { completenessPct: pct } });
}
