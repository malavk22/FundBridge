import { z } from 'zod';

// Same cleaning rules as the other schemas. No .default() here: PATCH uses .partial(),
// and a default would reset the field on every edit. A field left out on create gets the column default.
const text = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .nullish()
    .transform((value) => value || null);
const id = z
  .uuid()
  .nullish()
  .transform((value) => value ?? null);
const year = z
  .number()
  .int()
  .min(1950)
  .max(new Date().getFullYear())
  .nullish()
  .transform((value) => value ?? null);

export const portfolioSchema = z.strictObject({
  companyName: z.string().trim().min(1).max(200),
  sectorId: id,
  stageAtEntryId: id,
  year,
  amountBand: z
    .enum(['LT_25L', 'L25_CR1', 'CR_1_5', 'GT_5CR'])
    .nullish()
    .transform((value) => value ?? null),
  status: z.enum(['ACTIVE', 'ACQUIRED', 'IPO', 'SHUT_DOWN', 'WRITTEN_OFF']).optional(),
  isPublic: z.boolean().optional(),
  coInvestorsText: text(1000),
});

export const exitSchema = z.strictObject({
  portfolioItemId: z.uuid(),
  kind: z.enum(['ACQUISITION', 'IPO', 'BUYBACK', 'SECONDARY']),
  year,
  multiple: z
    .number()
    .min(0)
    .max(999999.99)
    .nullish()
    .transform((value) =>
      value === null || value === undefined ? null : Math.round(value * 100) / 100,
    ),
});
