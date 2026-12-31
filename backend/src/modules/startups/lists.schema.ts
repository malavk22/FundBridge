import { z } from 'zod';
import { paiseSchema } from '../../lib/money.js';

// Same cleaning rules as startups.schema.ts: empty and missing values become null.
// The lists have no fileId or proofFileId yet: files arrive with the data room (milestone 10).
const text = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .nullish()
    .transform((value) => value || null);
const required = (max: number) => z.string().trim().min(1).max(max);
const url = text(200).pipe(z.url().nullable());
const whole = (min: number, max: number) =>
  z
    .number()
    .int()
    .min(min)
    .max(max)
    .nullish()
    .transform((value) => value ?? null);
const paise = paiseSchema.nullish().transform((value) => value ?? null);
const percent = z
  .number()
  .min(0)
  .max(100)
  .nullish()
  .transform((value) =>
    value === null || value === undefined ? null : Math.round(value * 100) / 100,
  );
// No .default() anywhere in this file: PATCH uses .partial(), and a default would reset the field on every edit.
// A field that is left out on create gets the default of the database column.
const yes = z.boolean().optional();
const count = z.number().int().min(0).max(100).optional();
const day = z.iso
  .date()
  .nullish()
  .transform((value) => (value ? new Date(`${value}T00:00:00.000Z`) : null));

export const founderSchema = z.strictObject({
  fullName: required(100),
  roleTitle: required(100),
  isFullTime: yes,
  education: z
    .array(
      z.strictObject({
        degree: required(100),
        institution: required(100),
        year: z.number().int().min(1950).max(2100),
      }),
    )
    .max(10)
    .nullish()
    .transform((value) => value ?? null),
  yearsExperience: whole(0, 80),
  domainYears: whole(0, 80),
  pastRoles: z
    .array(z.strictObject({ company: required(100), title: required(100) }))
    .max(10)
    .nullish()
    .transform((value) => value ?? null),
  pastStartupsCount: count,
  pastExitsCount: count,
  linkedinUrl: url,
  equityPct: percent,
  sortOrder: z.number().int().min(0).max(1000).optional(),
});

// The month is typed as "2026-03" and stored as the first day of that month
const month = z
  .string()
  .regex(/^\d{4}-(0[1-9]|1[0-2])$/, 'Use the form YYYY-MM')
  .transform((value) => new Date(`${value}-01T00:00:00.000Z`));

export const metricSchema = z.strictObject({
  month,
  mrrPaise: paise,
  revenuePaise: paise,
  customers: whole(0, 1_000_000_000),
  activeUsers: whole(0, 1_000_000_000),
  churnPct: percent,
  cacPaise: paise,
  ltvPaise: paise,
  grossMarginPct: percent,
  burnPaise: paise,
  cashPaise: paise,
});

export const financialSchema = z.strictObject({
  fiscalYear: z
    .string()
    .trim()
    .regex(/^FY\d{2}$/, 'Use the form FY25'),
  revenuePaise: paise,
  profitPaise: paise,
  isAudited: yes,
});

export const priorFundingSchema = z.strictObject({
  roundName: required(100),
  amountPaise: paise,
  date: day,
  investorsText: text(1000),
  valuationPaise: paise,
});

export const achievementSchema = z.strictObject({
  kind: z.enum(['AWARD', 'INCUBATOR', 'GRANT', 'MEDIA', 'PILOT', 'PARTNERSHIP', 'TENDER']),
  title: required(200),
  issuer: text(200),
  date: day,
  url,
});

export const ipSchema = z.strictObject({
  kind: z.enum(['PATENT', 'TRADEMARK', 'COPYRIGHT', 'DESIGN']),
  number: text(100),
  title: required(200),
  status: z.enum(['FILED', 'GRANTED']),
});

export const riskSchema = z.strictObject({
  kind: z.enum(['LEGAL_CASE', 'LICENCE', 'KEY_RISK', 'ESG']),
  description: required(2000),
});
