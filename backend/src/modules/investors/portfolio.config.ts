import type { Prisma } from '@prisma/client';
import type { ZodObject } from 'zod';
import { exitSchema, portfolioSchema } from './portfolio.schema.js';

// The few calls this code makes on a Prisma table. Portfolio items and exits both have them.
export type ChildRow = { id: string; investorId: string };
export type ChildTable = {
  findMany(args: { where: object; orderBy: unknown }): Promise<ChildRow[]>;
  findFirst(args: { where: { id: string; investorId: string } }): Promise<ChildRow | null>;
  create(args: { data: Record<string, unknown> }): Promise<ChildRow>;
  update(args: { where: { id: string }; data: Record<string, unknown> }): Promise<ChildRow>;
  delete(args: { where: { id: string } }): Promise<ChildRow>;
};

export type ChildResource = {
  path: 'portfolio' | 'exits'; // the address after /investors/:id/
  schema: ZodObject;
  patchSchema: ZodObject;
  model: 'portfolioItem' | 'exit';
  orderBy: unknown;
  // The rows other people may see: a private portfolio item and its exits stay hidden
  publicOnly: object;
};

export const childResources: ChildResource[] = [
  {
    path: 'portfolio',
    schema: portfolioSchema,
    patchSchema: portfolioSchema.partial(),
    model: 'portfolioItem',
    orderBy: [{ year: { sort: 'desc', nulls: 'last' } }, { createdAt: 'desc' }],
    publicOnly: { isPublic: true },
  },
  {
    path: 'exits',
    schema: exitSchema,
    // An exit cannot be moved to another portfolio item
    patchSchema: exitSchema.omit({ portfolioItemId: true }).partial(),
    model: 'exit',
    orderBy: [{ year: { sort: 'desc', nulls: 'last' } }, { createdAt: 'desc' }],
    publicOnly: { portfolioItem: { isPublic: true } },
  },
];

// Prisma gives every table its own argument types, so they cannot share one TypeScript type.
// Both tables have the same five calls (ChildTable), and this is the one place that says so.
export function tableOf(db: Prisma.TransactionClient, resource: ChildResource) {
  return db[resource.model] as unknown as ChildTable;
}
