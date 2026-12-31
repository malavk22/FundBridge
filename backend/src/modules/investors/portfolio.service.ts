import { Prisma } from '@prisma/client';
import { AppError } from '../../lib/errors.js';
import { prisma } from '../../lib/prisma.js';
import type { AuthUser } from '../../types/express.js';
import { recordAudit } from '../audit/audit.service.js';
import type { RequestContext } from '../auth/auth.types.js';
import { diffFields } from '../startups/versions.js';
import { refreshCompleteness } from './completeness.js';
import { getInvestorOrg } from './investors.service.js';
import { tableOf, type ChildResource, type ChildRow } from './portfolio.config.js';

export type Change =
  | { action: 'CREATE'; data: Record<string, unknown> }
  | { action: 'UPDATE'; id: string; data: Record<string, unknown> }
  | { action: 'DELETE'; id: string };

// What the page gets: no investorId or createdAt, the multiple as a number
function plainRow(row: ChildRow) {
  const plain: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(row as Record<string, unknown>)) {
    if (key === 'investorId' || key === 'createdAt') continue;
    plain[key] = value instanceof Prisma.Decimal ? value.toNumber() : value;
  }
  return plain;
}

// Any logged-in user may read. Other people do not get private portfolio items or their exits.
export async function listItems(user: AuthUser, orgId: string, resource: ChildResource) {
  await getInvestorOrg(orgId);
  const profile = await prisma.investorProfile.findUnique({ where: { orgId } });
  if (!profile) return [];

  const where = {
    investorId: profile.id,
    ...(user.orgId === orgId ? {} : resource.publicOnly),
  };
  const rows = await tableOf(prisma, resource).findMany({ where, orderBy: resource.orderBy });
  return rows.map(plainRow);
}

function unknownId(field: string) {
  return new AppError(400, 'VALIDATION_ERROR', `Unknown ${field}`, [{ path: [field] }]);
}

// Ids that point to other rows must exist (and an exit must belong to a portfolio item of this investor)
async function checkReferences(
  tx: Prisma.TransactionClient,
  resource: ChildResource,
  investorId: string,
  data: Record<string, unknown>,
) {
  if (resource.path === 'exits') {
    const itemId = data.portfolioItemId as string | undefined;
    if (itemId && !(await tx.portfolioItem.findFirst({ where: { id: itemId, investorId } }))) {
      throw unknownId('portfolioItemId');
    }
    return;
  }
  const sectorId = data.sectorId as string | null | undefined;
  if (sectorId && !(await tx.sector.findUnique({ where: { id: sectorId } }))) {
    throw unknownId('sectorId');
  }
  const stageId = data.stageAtEntryId as string | null | undefined;
  if (stageId && !(await tx.stage.findUnique({ where: { id: stageId } }))) {
    throw unknownId('stageAtEntryId');
  }
}

// Every field set to null, to record what a deleted row held
function blanks(resource: ChildResource) {
  return Object.fromEntries(Object.keys(resource.schema.shape).map((field) => [field, null]));
}

async function applyChange(
  tx: Prisma.TransactionClient,
  user: AuthUser,
  orgId: string,
  resource: ChildResource,
  change: Change,
) {
  const profile = await tx.investorProfile.findUnique({ where: { orgId } });
  if (!profile) throw new AppError(409, 'PROFILE_NOT_STARTED', 'Fill in the profile first');
  const table = tableOf(tx, resource);

  // The row must belong to this investor, so an id from another investor is a plain 404
  let before: ChildRow | null = null;
  if (change.action !== 'CREATE') {
    before = await table.findFirst({ where: { id: change.id, investorId: profile.id } });
    if (!before) throw new AppError(404, 'NOT_FOUND', 'Not found');
  }
  if (change.action !== 'DELETE') await checkReferences(tx, resource, profile.id, change.data);

  let row: ChildRow;
  let fields;
  if (change.action === 'CREATE') {
    fields = diffFields(null, change.data);
    row = await table.create({ data: { ...change.data, investorId: profile.id } });
  } else if (change.action === 'UPDATE') {
    fields = diffFields(before, change.data);
    if (Object.keys(fields).length === 0) return { row: before as ChildRow, changed: false };
    row = await table.update({ where: { id: change.id }, data: change.data });
  } else {
    fields = diffFields(before, blanks(resource));
    row = await table.delete({ where: { id: change.id } });
  }

  await refreshCompleteness(tx, profile);
  await tx.profileVersion.create({
    data: {
      entityType: 'INVESTOR',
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
  resource: ChildResource,
  change: Change,
  ctx: RequestContext,
) {
  await getInvestorOrg(orgId);
  const done = await prisma.$transaction((tx) => applyChange(tx, user, orgId, resource, change));

  if (done.changed) {
    await recordAudit({
      actorUserId: user.id,
      actorOrgId: orgId,
      action: 'INVESTOR_PROFILE_UPDATED',
      entityType: 'investor_profile',
      entityId: done.row.investorId,
      ...ctx,
      details: { section: resource.path, action: change.action, itemId: done.row.id },
    });
  }
  return change.action === 'DELETE' ? null : plainRow(done.row);
}
