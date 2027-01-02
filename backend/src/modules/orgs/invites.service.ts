import { Prisma, type OrgPermission } from '@prisma/client';
import { AppError } from '../../lib/errors.js';
import { lockInvite } from '../../lib/lock.js';
import { prisma } from '../../lib/prisma.js';
import { randomToken, sha256 } from '../../lib/tokens.js';
import { FOUNDER_ROLES, INVESTOR_ROLES } from '../../middleware/requireRole.js';
import type { AuthUser } from '../../types/express.js';
import { recordAudit } from '../audit/audit.service.js';
import type { RequestContext } from '../auth/auth.types.js';
import { sendInviteEmail } from './orgs.emails.js';

const INVITE_DAYS = 7;

export async function createInvite(
  actor: AuthUser,
  orgId: string,
  input: { email: string; permission: OrgPermission },
  ctx: RequestContext,
) {
  const org = await prisma.organisation.findFirst({ where: { id: orgId, deletedAt: null } });
  if (!org) throw new AppError(404, 'NOT_FOUND', 'Organisation not found');

  const alreadyMember = await prisma.orgMember.findFirst({
    where: { orgId, user: { email: input.email } },
  });
  if (alreadyMember) throw new AppError(409, 'ALREADY_MEMBER', 'This person is already a member');

  // Only the newest invite for an email works
  const now = new Date();
  await prisma.orgInvite.updateMany({
    where: { orgId, email: input.email, acceptedAt: null, expiresAt: { gt: now } },
    data: { expiresAt: now },
  });

  const token = randomToken(32);
  const invite = await prisma.orgInvite.create({
    data: {
      orgId,
      email: input.email,
      permission: input.permission,
      tokenHash: sha256(token),
      invitedBy: actor.id,
      expiresAt: new Date(now.getTime() + INVITE_DAYS * 24 * 60 * 60 * 1000),
    },
  });

  await sendInviteEmail(input.email, org.name, token);
  await recordAudit({
    actorUserId: actor.id,
    actorOrgId: orgId,
    action: 'ORG_INVITE_SENT',
    entityType: 'org_invite',
    entityId: invite.id,
    ...ctx,
    details: { email: input.email, permission: input.permission },
  });
  // The token is only in the email, never in the answer
  return {
    id: invite.id,
    email: invite.email,
    permission: invite.permission,
    expiresAt: invite.expiresAt,
  };
}

// For the invite page before login: only the organisation name and the role on offer.
// The answer is the same 404 for an unknown, used, expired or deleted-organisation token.
export async function previewInvite(token: string) {
  const invite = await prisma.orgInvite.findUnique({
    where: { tokenHash: sha256(token) },
    select: {
      permission: true,
      acceptedAt: true,
      expiresAt: true,
      org: { select: { name: true, deletedAt: true } },
    },
  });
  if (!invite || invite.acceptedAt || invite.expiresAt <= new Date() || invite.org.deletedAt) {
    throw new AppError(404, 'NOT_FOUND', 'This invite is invalid or has expired');
  }
  return { orgName: invite.org.name, permission: invite.permission };
}

export async function acceptInvite(actor: AuthUser, token: string, ctx: RequestContext) {
  const invalid = () => new AppError(400, 'INVALID_TOKEN', 'This invite is invalid or has expired');

  const invite = await prisma.orgInvite.findUnique({
    where: { tokenHash: sha256(token) },
    include: { org: true },
  });
  if (!invite || invite.acceptedAt || invite.expiresAt <= new Date() || invite.org.deletedAt) {
    throw invalid();
  }

  const account = await prisma.user.findUniqueOrThrow({ where: { id: actor.id } });
  if (account.email !== invite.email) {
    throw new AppError(
      403,
      'INVITE_EMAIL_MISMATCH',
      'This invite was sent to a different email address',
    );
  }
  if (actor.orgId) {
    throw new AppError(409, 'ALREADY_IN_ORG', 'You already belong to an organisation');
  }

  // A founder account joins a startup, an investor account joins an investor organisation
  const isStartup = invite.org.kind === 'STARTUP';
  const sideRoles = isStartup ? FOUNDER_ROLES : INVESTOR_ROLES;
  if (!sideRoles.includes(actor.role)) {
    throw new AppError(
      403,
      'ACCOUNT_TYPE_MISMATCH',
      'This invite is for a different type of account',
    );
  }
  const memberRole = isStartup ? 'FOUNDER_MEMBER' : 'INVESTOR_ANALYST';

  try {
    await prisma.$transaction(async (tx) => {
      // Single use, and checked again here: the owner may have cancelled it since it was read above.
      // The lock makes a cancel at the same moment finish first, before the time is read.
      await lockInvite(tx, invite.id);
      const now = new Date();
      const used = await tx.orgInvite.updateMany({
        where: { id: invite.id, acceptedAt: null, expiresAt: { gt: now } },
        data: { acceptedAt: now },
      });
      if (used.count !== 1) throw invalid();
      await tx.orgMember.create({
        data: { orgId: invite.orgId, userId: actor.id, permission: invite.permission },
      });
      await tx.user.update({ where: { id: actor.id }, data: { role: memberRole } });
    });
  } catch (error) {
    // Two accepts at once: the second one hits "a user belongs to at most one org"
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      throw new AppError(409, 'ALREADY_IN_ORG', 'You already belong to an organisation');
    }
    throw error;
  }

  await recordAudit({
    actorUserId: actor.id,
    actorOrgId: invite.orgId,
    action: 'ORG_INVITE_ACCEPTED',
    entityType: 'org_invite',
    entityId: invite.id,
    ...ctx,
    details: { permission: invite.permission },
  });
  return { orgId: invite.orgId, permission: invite.permission };
}

// Invites that can still be accepted
export async function listInvites(orgId: string) {
  return prisma.orgInvite.findMany({
    where: { orgId, acceptedAt: null, expiresAt: { gt: new Date() } },
    select: { id: true, email: true, permission: true, expiresAt: true },
    orderBy: { createdAt: 'desc' },
  });
}

// The link in the email stops working at once
export async function cancelInvite(
  actor: AuthUser,
  orgId: string,
  inviteId: string,
  ctx: RequestContext,
) {
  const now = new Date();
  const cancelled = await prisma.orgInvite.updateMany({
    where: { id: inviteId, orgId, acceptedAt: null, expiresAt: { gt: now } },
    data: { expiresAt: now },
  });
  if (cancelled.count === 0) throw new AppError(404, 'NOT_FOUND', 'Invite not found');
  await recordAudit({
    actorUserId: actor.id,
    actorOrgId: orgId,
    action: 'ORG_INVITE_CANCELLED',
    entityType: 'org_invite',
    entityId: inviteId,
    ...ctx,
  });
}
