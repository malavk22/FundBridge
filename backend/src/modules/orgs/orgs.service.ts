import { Prisma, type OrgKind } from '@prisma/client';
import { randomBytes } from 'node:crypto';
import { AppError } from '../../lib/errors.js';
import { prisma } from '../../lib/prisma.js';
import { FOUNDER_ROLES, INVESTOR_ROLES } from '../../middleware/requireRole.js';
import type { AuthUser } from '../../types/express.js';
import { recordAudit } from '../audit/audit.service.js';
import type { RequestContext } from '../auth/auth.types.js';

type OrgFields = {
  name?: string;
  website?: string | null;
  city?: string | null;
  state?: string | null;
};

// What anyone logged in may see about an organisation
const publicFields = {
  id: true,
  kind: true,
  name: true,
  slug: true,
  logoKey: true,
  website: true,
  city: true,
  state: true,
  country: true,
} as const;

function slugify(name: string) {
  const slug = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return slug.slice(0, 50) || 'org';
}

// "krishi-grid-labs", or "krishi-grid-labs-3fa9" when that one is taken
async function freeSlug(name: string) {
  const base = slugify(name);
  let slug = base;
  for (let tries = 0; tries < 5; tries += 1) {
    if (!(await prisma.organisation.findUnique({ where: { slug } }))) break;
    slug = `${base}-${randomBytes(2).toString('hex')}`;
  }
  return slug;
}

// The side of the platform comes from the user's role, never from the request
function kindFor(user: AuthUser): { kind: OrgKind; ownerRole: 'FOUNDER_OWNER' | 'INVESTOR_OWNER' } {
  if (FOUNDER_ROLES.includes(user.role)) return { kind: 'STARTUP', ownerRole: 'FOUNDER_OWNER' };
  if (INVESTOR_ROLES.includes(user.role)) return { kind: 'INVESTOR', ownerRole: 'INVESTOR_OWNER' };
  throw new AppError(403, 'FORBIDDEN', 'Only founder and investor accounts have an organisation');
}

export async function createOrg(
  user: AuthUser,
  input: OrgFields & { name: string },
  ctx: RequestContext,
) {
  const { kind, ownerRole } = kindFor(user);
  if (user.orgId)
    throw new AppError(409, 'ALREADY_IN_ORG', 'You already belong to an organisation');

  const slug = await freeSlug(input.name);
  let org;
  try {
    org = await prisma.$transaction(async (tx) => {
      const created = await tx.organisation.create({
        data: { ...input, kind, slug, createdBy: user.id },
        select: publicFields,
      });
      await tx.orgMember.create({
        data: { orgId: created.id, userId: user.id, permission: 'OWNER' },
      });
      // A removed team member who starts their own organisation becomes an owner
      await tx.user.update({ where: { id: user.id }, data: { role: ownerRole } });
      return created;
    });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      throw new AppError(
        409,
        'ORG_CONFLICT',
        'Could not create the organisation, please try again',
      );
    }
    throw error;
  }

  await recordAudit({
    actorUserId: user.id,
    actorOrgId: org.id,
    action: 'ORG_CREATED',
    entityType: 'org',
    entityId: org.id,
    ...ctx,
    details: { kind },
  });
  return org;
}

export async function getPublicOrg(orgId: string) {
  const org = await prisma.organisation.findFirst({
    where: { id: orgId, deletedAt: null },
    select: publicFields,
  });
  if (!org) throw new AppError(404, 'NOT_FOUND', 'Organisation not found');
  return org;
}

export async function updateOrg(orgId: string, input: OrgFields) {
  await getPublicOrg(orgId);
  return prisma.organisation.update({ where: { id: orgId }, data: input, select: publicFields });
}
