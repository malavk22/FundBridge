import { z } from 'zod';
import { paiseSchema } from '../../lib/money.js';

// PUT replaces a whole section: a field that is left out or empty is cleared (stored as null).
const text = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .nullish()
    .transform((value) => value || null);
const url = text(200).pipe(z.url().nullable());
const id = z
  .uuid()
  .nullish()
  .transform((value) => value ?? null);
const whole = (min: number, max: number) =>
  z
    .number()
    .int()
    .min(min)
    .max(max)
    .nullish()
    .transform((value) => value ?? null);
const paise = paiseSchema.nullish().transform((value) => value ?? null);
const nullable = <const T extends [string, ...string[]]>(values: T) =>
  z
    .enum(values)
    .nullish()
    .transform((value) => value ?? null);

const visibility = z.enum(['PUBLIC', 'VERIFIED_INVESTORS', 'CONNECTIONS_ONLY']);

export const basicsSchema = z.strictObject({
  legalName: z.string().trim().min(2).max(200),
  entityType: nullable([
    'PVT_LTD',
    'LLP',
    'PARTNERSHIP',
    'PROPRIETORSHIP',
    'SECTION_8',
    'TRUST_SOCIETY',
    'INDIVIDUAL',
  ]),
  cinOrLlpin: text(30),
  gstin: text(20),
  dpiitNumber: text(40),
  udyamNumber: text(40),
  foundedYear: whole(1800, new Date().getFullYear()),
  tagline: text(120),
  description: text(5000),
  sectorId: id,
  subSectorId: id,
  businessType: nullable(['B2B', 'B2C', 'B2B2C', 'D2C', 'MARKETPLACE', 'SAAS', 'OTHER']),
  stageId: id,
  locationId: id,
  teamSize: whole(1, 1_000_000),
  website: url,
  demoVideoUrl: url,
});

export const productSchema = z.strictObject({
  problem: text(5000),
  solution: text(5000),
  uniqueValue: text(5000),
  revenueModel: text(5000),
  pricing: text(5000),
  targetCustomer: text(5000),
  gtmPlan: text(5000),
  trl: whole(1, 9),
});

// TAM (total market) >= SAM (part you can serve) >= SOM (part you can win). Empty sizes are not compared.
export const marketSchema = z
  .strictObject({
    tamPaise: paise,
    samPaise: paise,
    somPaise: paise,
    marketSources: text(5000),
    competitors: text(5000),
  })
  .superRefine((market, ctx) => {
    const { tamPaise: tam, samPaise: sam, somPaise: som } = market;
    if (sam !== null && tam !== null && sam > tam) {
      ctx.addIssue({
        code: 'custom',
        path: ['samPaise'],
        message: 'SAM (market you can serve) cannot be more than TAM (total market)',
      });
    }
    if (som !== null && sam !== null && som > sam) {
      ctx.addIssue({
        code: 'custom',
        path: ['somPaise'],
        message: 'SOM (market you can win) cannot be more than SAM (market you can serve)',
      });
    }
    // Only when SAM is empty: with SAM filled, the two checks above already cover it
    if (som !== null && sam === null && tam !== null && som > tam) {
      ctx.addIssue({
        code: 'custom',
        path: ['somPaise'],
        message: 'SOM (market you can win) cannot be more than TAM (total market)',
      });
    }
  });

// Financial details stay hidden until a connection is accepted (hard rule in CLAUDE.md),
// so financials cannot be made more open than CONNECTIONS_ONLY.
export const privacySchema = z.strictObject({
  privacyBasics: visibility,
  privacyTeam: visibility,
  privacyTraction: visibility,
  privacyFinancials: z.literal('CONNECTIONS_ONLY', {
    error: 'Financials can only be shared after a connection is accepted',
  }),
});

export const basicsFields = Object.keys(basicsSchema.shape);
// Registration numbers: only for the own team, whatever the privacy settings say
export const ownTeamFields = ['cinOrLlpin', 'gstin', 'dpiitNumber', 'udyamNumber'];
export const productFields = Object.keys(productSchema.shape);
export const marketFields = Object.keys(marketSchema.shape);

export type BasicsInput = z.output<typeof basicsSchema>;
