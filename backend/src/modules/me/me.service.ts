import { prisma } from '../../lib/prisma.js';
import { publicUser } from '../auth/auth.types.js';

// The user, plus the organisation and permission the frontend needs after login
export async function getMe(userId: string) {
  const user = await prisma.user.findUniqueOrThrow({
    where: { id: userId },
    include: { orgMember: { include: { org: true } } },
  });
  const member = user.orgMember;
  return {
    ...publicUser(user),
    org: member
      ? { id: member.org.id, kind: member.org.kind, name: member.org.name, slug: member.org.slug }
      : null,
    permission: member?.permission ?? null,
  };
}

export async function updateMe(userId: string, input: { fullName: string }) {
  await prisma.user.update({ where: { id: userId }, data: input });
  return getMe(userId);
}
