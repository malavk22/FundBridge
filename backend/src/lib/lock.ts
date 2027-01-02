import type { Prisma } from '@prisma/client';

// Row locks for "check, then write" rules. The lock is held until the transaction ends, so a second
// request for the same row waits, then reads the data the first one saved, and its own check is right.
// Call these first inside prisma.$transaction, before reading what the check depends on.

export async function lockRound(tx: Prisma.TransactionClient, roundId: string) {
  await tx.$queryRaw`SELECT id FROM funding_rounds WHERE id = ${roundId}::uuid FOR UPDATE`;
}

export async function lockStartup(tx: Prisma.TransactionClient, startupId: string) {
  await tx.$queryRaw`SELECT id FROM startup_profiles WHERE id = ${startupId}::uuid FOR UPDATE`;
}

export async function lockInvite(tx: Prisma.TransactionClient, inviteId: string) {
  await tx.$queryRaw`SELECT id FROM org_invites WHERE id = ${inviteId}::uuid FOR UPDATE`;
}
