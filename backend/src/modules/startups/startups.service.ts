import type { Prisma, StartupProfile } from '@prisma/client';
import { AppError } from '../../lib/errors.js';
import { prisma } from '../../lib/prisma.js';
import type { AuthUser } from '../../types/express.js';
import { recordAudit } from '../audit/audit.service.js';
import type { RequestContext } from '../auth/auth.types.js';
import { getPublicOrg } from '../orgs/orgs.service.js';
import { loadRowCounts, sectionShares, startupCompleteness } from './completeness.js';
import { canSee, lockedSections, type Viewer } from './privacy.js';
import {
  basicsFields,
  marketFields,
  ownTeamFields,
  productFields,
  type BasicsInput,
} from './startups.schema.js';
import { diffFields } from './versions.js';

export type Section = 'basics' | 'product' | 'market' | 'privacy';

function pick(profile: StartupProfile, fields: string[]) {
  const source = profile as Record<string, unknown>;
  return Object.fromEntries(fields.map((field) => [field, source[field]]));
}

export async function getStartupOrg(orgId: string) {
  const org = await getPublicOrg(orgId);
  if (org.kind !== 'STARTUP') throw new AppError(404, 'NOT_FOUND', 'Startup not found');
  return org;
}

// What this viewer may see. Product and market follow the "basics" privacy setting (the docs give them none).
function shapeProfile(profile: StartupProfile, viewer: Viewer) {
  const basicsVisible = canSee(profile.privacyBasics, viewer);
  const shownBasics = viewer.isOwnTeam
    ? basicsFields
    : basicsFields.filter((field) => !ownTeamFields.includes(field));
  const shaped: Record<string, unknown> = {
    id: profile.id,
    basics: basicsVisible ? pick(profile, shownBasics) : null,
    product: basicsVisible ? pick(profile, productFields) : null,
    market: basicsVisible ? pick(profile, marketFields) : null,
    locked: lockedSections(profile, viewer),
  };
  if (viewer.isOwnTeam) {
    shaped.completenessPct = Number(profile.completenessPct);
    shaped.visibility = {
      basics: profile.privacyBasics,
      team: profile.privacyTeam,
      traction: profile.privacyTraction,
      financials: profile.privacyFinancials,
    };
  }
  return shaped;
}

// profile is null until the founders save the basics for the first time
export async function getStartupProfile(user: AuthUser, orgId: string) {
  const org = await getStartupOrg(orgId);
  const profile = await prisma.startupProfile.findUnique({ where: { orgId } });
  const viewer = { isOwnTeam: user.orgId === orgId };
  if (!profile) return { org, profile: null };
  const shaped = shapeProfile(profile, viewer);
  // The own team also gets how full each section is, for the marks next to the sections
  if (viewer.isOwnTeam)
    shaped.sections = sectionShares(profile, await loadRowCounts(prisma, profile.id));
  return { org, profile: shaped };
}

function unknownId(field: string) {
  return new AppError(400, 'VALIDATION_ERROR', `Unknown ${field}`, [{ path: [field] }]);
}

async function checkLookupIds(tx: Prisma.TransactionClient, data: BasicsInput) {
  if (data.sectorId && !(await tx.sector.findUnique({ where: { id: data.sectorId } }))) {
    throw unknownId('sectorId');
  }
  if (data.subSectorId) {
    const sub = await tx.sector.findUnique({ where: { id: data.subSectorId } });
    if (!sub || sub.parentId !== data.sectorId) throw unknownId('subSectorId');
  }
  if (data.stageId && !(await tx.stage.findUnique({ where: { id: data.stageId } }))) {
    throw unknownId('stageId');
  }
  if (data.locationId && !(await tx.location.findUnique({ where: { id: data.locationId } }))) {
    throw unknownId('locationId');
  }
}

export async function updateSection(
  user: AuthUser,
  orgId: string,
  section: Section,
  data: Record<string, unknown>,
  ctx: RequestContext,
) {
  await getStartupOrg(orgId);

  const result = await prisma.$transaction(async (tx) => {
    const before = await tx.startupProfile.findUnique({ where: { orgId } });
    if (!before && section !== 'basics') {
      throw new AppError(409, 'PROFILE_NOT_STARTED', 'Fill in the basics first');
    }
    if (section === 'basics') await checkLookupIds(tx, data as BasicsInput);

    const changes = diffFields(before, data);
    if (before && Object.keys(changes).length === 0) return { profile: before, changes };

    let profile = before
      ? await tx.startupProfile.update({ where: { orgId }, data })
      : await tx.startupProfile.create({ data: { orgId, ...(data as BasicsInput) } });

    // The completeness depends on the profile and on rows in other tables, so it is worked out after the save
    const pct = startupCompleteness(profile, await loadRowCounts(tx, profile.id));
    if (pct !== Number(profile.completenessPct)) {
      profile = await tx.startupProfile.update({
        where: { orgId },
        data: { completenessPct: pct },
      });
    }
    await tx.profileVersion.create({
      data: { entityType: 'STARTUP', entityId: profile.id, changedBy: user.id, changes },
    });
    return { profile, changes };
  });

  if (Object.keys(result.changes).length > 0) {
    await recordAudit({
      actorUserId: user.id,
      actorOrgId: orgId,
      action: 'STARTUP_PROFILE_UPDATED',
      entityType: 'startup_profile',
      entityId: result.profile.id,
      ...ctx,
      details: { section, fields: Object.keys(result.changes) },
    });
  }
  return shapeProfile(result.profile, { isOwnTeam: true });
}
