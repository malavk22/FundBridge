import { Prisma } from '@prisma/client';
import { AppError } from '../../lib/errors.js';
import { lockStartup } from '../../lib/lock.js';
import { prisma } from '../../lib/prisma.js';
import type { AuthUser } from '../../types/express.js';
import { recordAudit } from '../audit/audit.service.js';
import type { RequestContext } from '../auth/auth.types.js';
import { refreshCompleteness } from './completeness.js';
import { checkFounderEquity } from './equity.js';
import { tableOf, type ListResource, type ListRow } from './lists.config.js';
import { canSee, lockedSections } from './privacy.js';
import { getStartupOrg } from './startups.service.js';
import { diffFields } from './versions.js';

export type Change =
  | { action: 'CREATE'; data: Record<string, unknown> }
  | { action: 'UPDATE'; id: string; data: Record<string, unknown> }
  | { action: 'DELETE'; id: string };

// What the page gets: no startupId or createdAt, percentages as numbers, dates as YYYY-MM-DD.
// (BigInt money is turned into strings by the json replacer in app.ts.)
function plainRow(row: ListRow) {
  const plain: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(row as Record<string, unknown>)) {
    if (key === 'startupId' || key === 'createdAt') continue;
    if (value instanceof Prisma.Decimal) plain[key] = value.toNumber();
    else if (value instanceof Date) plain[key] = value.toISOString().slice(0, 10);
    else plain[key] = value;
  }
  return plain;
}

export async function listItems(user: AuthUser, orgId: string, resource: ListResource) {
  await getStartupOrg(orgId);
  const profile = await prisma.startupProfile.findUnique({ where: { orgId } });
  if (!profile) return [];

  const viewer = { isOwnTeam: user.orgId === orgId };
  if (lockedSections(profile, viewer).includes(resource.section)) {
    throw new AppError(403, 'SECTION_LOCKED', 'This section is not shared with you yet');
  }
  const rows = await tableOf(prisma, resource).findMany({
    where: { startupId: profile.id },
    orderBy: resource.orderBy,
  });
  // Money in the monthly figures (every field ending in "Paise") is financial information: it needs
  // a connection whatever the traction setting says. The other figures follow the traction setting.
  const hideMoney = resource.path === 'metrics' && !canSee('CONNECTIONS_ONLY', viewer);
  return rows.map((row) => (hideMoney ? withoutMoney(plainRow(row)) : plainRow(row)));
}

function withoutMoney(row: Record<string, unknown>) {
  return Object.fromEntries(Object.entries(row).filter(([key]) => !key.endsWith('Paise')));
}

// Every field set to null, to record what a deleted row held
function blanks(resource: ListResource) {
  return Object.fromEntries(Object.keys(resource.schema.shape).map((field) => [field, null]));
}

async function applyChange(
  tx: Prisma.TransactionClient,
  user: AuthUser,
  orgId: string,
  resource: ListResource,
  change: Change,
) {
  const profile = await tx.startupProfile.findUnique({ where: { orgId } });
  if (!profile) throw new AppError(409, 'PROFILE_NOT_STARTED', 'Fill in the basics first');
  const table = tableOf(tx, resource);
  // The equity rule reads the other founders and then writes: one request at a time per startup
  if (resource.path === 'founders') await lockStartup(tx, profile.id);

  // The row must belong to this startup, so an id from another startup is a plain 404
  let before: ListRow | null = null;
  if (change.action !== 'CREATE') {
    before = await table.findFirst({ where: { id: change.id, startupId: profile.id } });
    if (!before) throw new AppError(404, 'NOT_FOUND', 'Not found');
  }

  if (resource.path === 'founders' && change.action !== 'DELETE') {
    const ignoreId = change.action === 'UPDATE' ? change.id : null;
    await checkFounderEquity(tx, profile.id, ignoreId, change.data.equityPct);
  }

  let row: ListRow;
  let fields;
  if (change.action === 'CREATE') {
    fields = diffFields(null, change.data);
    row = await table.create({ data: { ...change.data, startupId: profile.id } });
  } else if (change.action === 'UPDATE') {
    fields = diffFields(before, change.data);
    if (Object.keys(fields).length === 0) return { row: before as ListRow, changed: false };
    row = await table.update({ where: { id: change.id }, data: change.data });
  } else {
    fields = diffFields(before, blanks(resource));
    row = await table.delete({ where: { id: change.id } });
  }

  await refreshCompleteness(tx, profile);
  await tx.profileVersion.create({
    data: {
      entityType: 'STARTUP',
      entityId: profile.id,
      changedBy: user.id,
      changes: { list: resource.path, action: change.action, itemId: row.id, fields },
    },
  });
  return { row, changed: true };
}

export async function changeItem(
  user: AuthUser,
  orgId: string,
  resource: ListResource,
  change: Change,
  ctx: RequestContext,
) {
  await getStartupOrg(orgId);

  let done;
  try {
    done = await prisma.$transaction((tx) => applyChange(tx, user, orgId, resource, change));
  } catch (error) {
    // Only the metrics have a unique rule: one row per month
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      throw new AppError(409, 'ALREADY_EXISTS', 'You already have an entry for this month');
    }
    throw error;
  }

  if (done.changed) {
    await recordAudit({
      actorUserId: user.id,
      actorOrgId: orgId,
      action: 'STARTUP_PROFILE_UPDATED',
      entityType: 'startup_profile',
      entityId: done.row.startupId,
      ...ctx,
      details: { section: resource.path, action: change.action, itemId: done.row.id },
    });
  }
  return change.action === 'DELETE' ? null : plainRow(done.row);
}

// The edit history of a profile, newest first (the last 50)
export async function listVersions(orgId: string) {
  await getStartupOrg(orgId);
  const profile = await prisma.startupProfile.findUnique({ where: { orgId } });
  if (!profile) return [];
  return prisma.profileVersion.findMany({
    where: { entityType: 'STARTUP', entityId: profile.id },
    orderBy: { createdAt: 'desc' },
    take: 50,
    select: {
      id: true,
      changes: true,
      createdAt: true,
      changer: { select: { id: true, fullName: true } },
    },
  });
}
