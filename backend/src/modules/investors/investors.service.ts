import type { InvestorPrefKind, InvestorProfile, Prisma } from '@prisma/client';
import { AppError } from '../../lib/errors.js';
import { prisma } from '../../lib/prisma.js';
import type { AuthUser } from '../../types/express.js';
import { recordAudit } from '../audit/audit.service.js';
import type { RequestContext } from '../auth/auth.types.js';
import { getPublicOrg } from '../orgs/orgs.service.js';
import { diffFields } from '../startups/versions.js';
import {
  investorCompleteness,
  loadCounts,
  refreshCompleteness,
  sectionShares,
} from './completeness.js';
import { profileFields, type PreferenceInput } from './investors.schema.js';

export async function getInvestorOrg(orgId: string) {
  const org = await getPublicOrg(orgId);
  if (org.kind !== 'INVESTOR') throw new AppError(404, 'NOT_FOUND', 'Investor not found');
  return org;
}

type PreferenceRow = { kind: InvestorPrefKind; refId: string | null; value: string | null };

async function loadPreferences(investorId: string): Promise<PreferenceRow[]> {
  const rows = await prisma.investorPreference.findMany({
    where: { investorId },
    select: { kind: true, refId: true, value: true },
  });
  return sortPreferences(rows);
}

// A fixed order, so the same set always looks the same in the response and in the history
function sortPreferences(rows: PreferenceRow[]) {
  const key = (row: PreferenceRow) => `${row.kind}|${row.refId ?? ''}|${row.value ?? ''}`;
  return [...rows].sort((a, b) => key(a).localeCompare(key(b)));
}

// Investor profiles are open to every logged-in user (founders search them).
// Only the completeness figure is for the org's own team.
async function shapeProfile(profile: InvestorProfile, isOwnTeam: boolean) {
  const source = profile as Record<string, unknown>;
  const shaped: Record<string, unknown> = { id: profile.id };
  for (const field of profileFields) shaped[field] = source[field];
  shaped.preferences = await loadPreferences(profile.id);
  if (isOwnTeam) {
    shaped.completenessPct = Number(profile.completenessPct);
    // how full each section is, for the ticks on the edit page
    shaped.sections = sectionShares(profile, await loadCounts(prisma, profile.id));
  }
  return shaped;
}

// profile is null until the investor saves it for the first time
export async function getInvestorProfile(user: AuthUser, orgId: string) {
  const org = await getInvestorOrg(orgId);
  const profile = await prisma.investorProfile.findUnique({ where: { orgId } });
  return { org, profile: profile ? await shapeProfile(profile, user.orgId === orgId) : null };
}

export async function saveInvestorProfile(
  user: AuthUser,
  orgId: string,
  data: Record<string, unknown>,
  ctx: RequestContext,
) {
  await getInvestorOrg(orgId);

  const result = await prisma.$transaction(async (tx) => {
    const before = await tx.investorProfile.findUnique({ where: { orgId } });
    const changes = diffFields(before, data);
    if (before && Object.keys(changes).length === 0) return { profile: before, changes };

    let profile = before
      ? await tx.investorProfile.update({ where: { orgId }, data })
      : await tx.investorProfile.create({ data: { orgId, ...(data as ProfileCreate) } });

    // The completeness also depends on the preferences and the portfolio, so it is worked out after the save
    const pct = investorCompleteness(profile, await loadCounts(tx, profile.id));
    if (pct !== Number(profile.completenessPct)) {
      profile = await tx.investorProfile.update({
        where: { orgId },
        data: { completenessPct: pct },
      });
    }
    await tx.profileVersion.create({
      data: { entityType: 'INVESTOR', entityId: profile.id, changedBy: user.id, changes },
    });
    return { profile, changes };
  });

  if (Object.keys(result.changes).length > 0) {
    await recordAudit({
      actorUserId: user.id,
      actorOrgId: orgId,
      action: 'INVESTOR_PROFILE_UPDATED',
      entityType: 'investor_profile',
      entityId: result.profile.id,
      ...ctx,
      details: { section: 'profile', fields: Object.keys(result.changes) },
    });
  }
  return shapeProfile(result.profile, true);
}

type ProfileCreate = Omit<Prisma.InvestorProfileUncheckedCreateInput, 'orgId'>;

function badPreference(message: string) {
  return new AppError(400, 'VALIDATION_ERROR', message, [{ path: ['preferences'], message }]);
}

// Every sector, stage and location id must exist, and one sector cannot be both wanted and avoided
async function checkPreferences(tx: Prisma.TransactionClient, rows: PreferenceRow[]) {
  const idsOf = (...kinds: InvestorPrefKind[]) =>
    rows.filter((row) => kinds.includes(row.kind)).map((row) => row.refId as string);
  const sectorIds = idsOf('SECTOR', 'AVOID_SECTOR');
  const stageIds = idsOf('STAGE');
  const locationIds = idsOf('LOCATION');

  const found = await Promise.all([
    tx.sector.count({ where: { id: { in: sectorIds } } }),
    tx.stage.count({ where: { id: { in: stageIds } } }),
    tx.location.count({ where: { id: { in: locationIds } } }),
  ]);
  const wanted = [sectorIds, stageIds, locationIds].map((ids) => new Set(ids).size);
  if (found.some((count, index) => count !== wanted[index])) {
    throw badPreference('A sector, stage or location in the list does not exist');
  }
  const avoided = new Set(idsOf('AVOID_SECTOR'));
  if (idsOf('SECTOR').some((id) => avoided.has(id))) {
    throw badPreference('A sector cannot be both preferred and avoided');
  }
}

// Replaces every preference row with the list that was sent
export async function replacePreferences(
  user: AuthUser,
  orgId: string,
  input: PreferenceInput[],
  ctx: RequestContext,
) {
  await getInvestorOrg(orgId);

  // The same preference sent twice is stored once
  const unique = new Map<string, PreferenceRow>();
  for (const item of input) {
    const row = {
      kind: item.kind,
      refId: 'refId' in item ? item.refId : null,
      value: 'value' in item ? item.value : null,
    };
    unique.set(`${row.kind}|${row.refId}|${row.value}`, row);
  }
  const rows = sortPreferences([...unique.values()]);

  const result = await prisma.$transaction(async (tx) => {
    const profile = await tx.investorProfile.findUnique({ where: { orgId } });
    if (!profile) throw new AppError(409, 'PROFILE_NOT_STARTED', 'Fill in the profile first');
    await checkPreferences(tx, rows);

    const before = await tx.investorPreference.findMany({
      where: { investorId: profile.id },
      select: { kind: true, refId: true, value: true },
    });
    const changes = diffFields({ preferences: sortPreferences(before) }, { preferences: rows });
    if (Object.keys(changes).length === 0) return { profile, changes };

    await tx.investorPreference.deleteMany({ where: { investorId: profile.id } });
    await tx.investorPreference.createMany({
      data: rows.map((row) => ({ ...row, investorId: profile.id })),
    });
    await refreshCompleteness(tx, profile);
    await tx.profileVersion.create({
      data: { entityType: 'INVESTOR', entityId: profile.id, changedBy: user.id, changes },
    });
    return { profile, changes };
  });

  if (Object.keys(result.changes).length > 0) {
    await recordAudit({
      actorUserId: user.id,
      actorOrgId: orgId,
      action: 'INVESTOR_PROFILE_UPDATED',
      entityType: 'investor_profile',
      entityId: result.profile.id,
      ...ctx,
      details: { section: 'preferences', count: rows.length },
    });
  }
  return rows;
}
