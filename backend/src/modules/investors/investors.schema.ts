import { z } from 'zod';
import { paiseSchema } from '../../lib/money.js';

// Same cleaning rules as the startup schemas: PUT replaces the whole profile,
// so a field that is left out or empty is cleared (stored as null).
const text = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .nullish()
    .transform((value) => value || null);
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

export const investorTypes = [
  'ANGEL',
  'ANGEL_NETWORK',
  'VC_FUND',
  'CVC',
  'FAMILY_OFFICE',
  'CSR_FUND',
  'GOVT_SCHEME',
  'DEBT_LENDER',
  'INCUBATOR',
] as const;

// ticketMin <= typicalCheque <= ticketMax. Empty amounts are not compared.
export const profileSchema = z
  .strictObject({
    investorType: z.enum(investorTypes),
    sebiRegNumber: text(50),
    aifCategory: nullable(['CAT_I', 'CAT_II', 'CAT_III']),
    isAccredited: z.boolean().default(false),
    yearsInvesting: whole(0, 80),
    thesis: text(5000),
    mustHaves: text(2000),
    ticketMinPaise: paise,
    ticketMaxPaise: paise,
    typicalChequePaise: paise,
    yearlyBudgetBand: nullable(['LT_1CR', 'CR_1_10', 'CR_10_100', 'GT_100CR']),
    dealsPerYear: whole(0, 1000),
    openToInvest: z.boolean().default(true),
    leadsRounds: z.boolean().default(false),
    boardSeat: nullable(['NEVER', 'SOMETIMES', 'ALWAYS']),
    followOnPolicy: text(1000),
    decisionProcess: text(2000),
    typicalTimelineDays: whole(1, 730),
    docsUsuallyNeeded: text(2000),
    typicalTerms: text(2000),
    expertise: z
      .array(z.string().trim().min(1).max(50))
      .max(20)
      .nullish()
      .transform((value) => value ?? []),
  })
  .superRefine((data, ctx) => {
    const { ticketMinPaise: min, ticketMaxPaise: max, typicalChequePaise: typical } = data;
    const problem = (path: string, message: string) =>
      ctx.addIssue({ code: 'custom', path: [path], message });
    if (min !== null && max !== null && min > max) {
      problem('ticketMaxPaise', 'Largest ticket cannot be less than the smallest ticket');
    }
    if (typical !== null && min !== null && typical < min) {
      problem('typicalChequePaise', 'Typical cheque cannot be less than the smallest ticket');
    }
    if (typical !== null && max !== null && typical > max) {
      problem('typicalChequePaise', 'Typical cheque cannot be more than the largest ticket');
    }
  });

export const profileFields = Object.keys(profileSchema.shape);

// Preferences: sector, stage and location rows point to a lookup row, the other two hold a value
const byLookup = z.strictObject({
  kind: z.enum(['SECTOR', 'AVOID_SECTOR', 'STAGE', 'LOCATION']),
  refId: z.uuid(),
});
const instrument = z.strictObject({
  kind: z.literal('INSTRUMENT'),
  value: z.enum(['EQUITY', 'SAFE', 'CONVERTIBLE_NOTE', 'DEBT', 'GRANT']),
});
const businessType = z.strictObject({
  kind: z.literal('BUSINESS_TYPE'),
  value: z.enum(['B2B', 'B2C', 'B2B2C', 'D2C', 'MARKETPLACE', 'SAAS', 'OTHER']),
});

export const preferencesSchema = z.strictObject({
  preferences: z.array(z.discriminatedUnion('kind', [byLookup, instrument, businessType])).max(100),
});

export type PreferenceInput = z.output<typeof preferencesSchema>['preferences'][number];
