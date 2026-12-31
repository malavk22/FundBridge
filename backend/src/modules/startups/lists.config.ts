import type { Prisma } from '@prisma/client';
import type { ZodObject } from 'zod';
import type { PrivacySection } from './privacy.js';
import * as lists from './lists.schema.js';

// The few calls this code makes on a Prisma table. Every child table of a startup profile has them.
export type ListRow = { id: string; startupId: string };
export type ListTable = {
  findMany(args: { where: { startupId: string }; orderBy: unknown }): Promise<ListRow[]>;
  findFirst(args: { where: { id: string; startupId: string } }): Promise<ListRow | null>;
  create(args: { data: Record<string, unknown> }): Promise<ListRow>;
  update(args: { where: { id: string }; data: Record<string, unknown> }): Promise<ListRow>;
  delete(args: { where: { id: string } }): Promise<ListRow>;
};

// The names of the Prisma tables behind the lists, checked by TypeScript
type ListModel =
  | 'founder'
  | 'metricSnapshot'
  | 'financialStatement'
  | 'priorFunding'
  | 'achievement'
  | 'startupIp'
  | 'startupRisk';

export type ListResource = {
  path: string; // the address after /startups/:id/
  section: PrivacySection; // whose privacy setting guards the reading of this list
  schema: ZodObject;
  model: ListModel;
  orderBy: unknown;
};

// One entry per list in docs/05-api.md. Privacy: founders follow "team", metrics follow "traction",
// financial statements, prior funding and risks follow "financials" (the safest), and achievements
// and IP follow "basics".
export const listResources: ListResource[] = [
  {
    path: 'founders',
    section: 'team',
    schema: lists.founderSchema,
    model: 'founder',
    orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
  },
  {
    path: 'metrics',
    section: 'traction',
    schema: lists.metricSchema,
    model: 'metricSnapshot',
    orderBy: { month: 'desc' },
  },
  {
    path: 'financials',
    section: 'financials',
    schema: lists.financialSchema,
    model: 'financialStatement',
    orderBy: { fiscalYear: 'desc' },
  },
  {
    path: 'prior-funding',
    section: 'financials',
    schema: lists.priorFundingSchema,
    model: 'priorFunding',
    orderBy: [{ date: { sort: 'desc', nulls: 'last' } }, { createdAt: 'desc' }],
  },
  {
    path: 'achievements',
    section: 'basics',
    schema: lists.achievementSchema,
    model: 'achievement',
    orderBy: [{ date: { sort: 'desc', nulls: 'last' } }, { createdAt: 'desc' }],
  },
  {
    path: 'ip',
    section: 'basics',
    schema: lists.ipSchema,
    model: 'startupIp',
    orderBy: { createdAt: 'asc' },
  },
  {
    path: 'risks',
    section: 'financials',
    schema: lists.riskSchema,
    model: 'startupRisk',
    orderBy: { createdAt: 'asc' },
  },
];

// Prisma gives every table its own argument types, so they cannot share one TypeScript type.
// All seven tables have the same five calls (ListTable), and this is the one place that says so.
export function tableOf(db: Prisma.TransactionClient, resource: ListResource) {
  return db[resource.model] as unknown as ListTable;
}
