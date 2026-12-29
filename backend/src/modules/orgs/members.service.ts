import type { OrgPermission } from '@prisma/client';
import { AppError } from '../../lib/errors.js';
import { prisma } from '../../lib/prisma.js';
import type { AuthUser } from '../../types/express.js';
import { recordAudit } from '../audit/audit.service.js';
import type { RequestContext } from '../auth/auth.types.js';

async function findMember(orgId: string, memberId: string) {
  // Looking it up inside the org means an id from another org is simply "not found"
  const member = await prisma.orgMember.findFirst({ where: { id: memberId, orgId } });
  if (!member) throw new AppError(404, 'NOT_FOUND', 'Member not found');
  return member;
}

// An organisation must always keep one owner
async function assertNotLastOwner(orgId: string) {
  const owners = await prisma.orgMember.count({ where: { orgId, permission: 'OWNER' } });
  if (owners <= 1) {
    throw new AppError(409, 'LAST_OWNER', 'An organisation needs at least one owner');
  }
}

export async function listMembers(orgId: string) {
  const members = await prisma.orgMember.findMany({
    where: { orgId },
    include: { user: { select: { id: true, fullName: true, email: true } } },
    orderBy: { joinedAt: 'asc' },
  });
  return members.map((member) => ({
    id: member.id,
    userId: member.user.id,
    fullName: member.user.fullName,
    email: member.user.email,
    permission: member.permission,
    title: member.title,
    joinedAt: member.joinedAt,
  }));
}

export async function updateMember(
  actor: AuthUser,
  orgId: string,
  memberId: string,
  input: { permission?: OrgPermission; title?: string | null },
  ctx: RequestContext,
) {
  const member = await findMember(orgId, memberId);
  const permissionChanges = input.permission && input.permission !== member.permission;
  if (permissionChanges && member.permission === 'OWNER') await assertNotLastOwner(orgId);

  const updated = await prisma.orgMember.update({ where: { id: member.id }, data: input });

  if (permissionChanges) {
    await recordAudit({
      actorUserId: actor.id,
      actorOrgId: orgId,
      action: 'ORG_PERMISSION_CHANGED',
      entityType: 'org_member',
      entityId: member.id,
      ...ctx,
      details: { userId: member.userId, from: member.permission, to: input.permission },
    });
  }
  return { id: updated.id, permission: updated.permission, title: updated.title };
}

export async function removeMember(
  actor: AuthUser,
  orgId: string,
  memberId: string,
  ctx: RequestContext,
) {
  const member = await findMember(orgId, memberId);
  if (member.permission === 'OWNER') await assertNotLastOwner(orgId);

  await prisma.orgMember.delete({ where: { id: member.id } });
  await recordAudit({
    actorUserId: actor.id,
    actorOrgId: orgId,
    action: 'ORG_MEMBER_REMOVED',
    entityType: 'org_member',
    entityId: member.id,
    ...ctx,
    details: { userId: member.userId, permission: member.permission },
  });
}
