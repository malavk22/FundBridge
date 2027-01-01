import { z } from 'zod';
import { unitToPaise } from '../../lib/money';
import { normaliseWebsite } from '../../lib/url';

// The server checks all of this again. These rules give the message next to the field.
const optionalText = (max: number) => z.string().trim().max(max, `Use ${max} characters or fewer`);
const optionalUrl = z
  .string()
  .refine((value) => value === '' || z.url().safeParse(normaliseWebsite(value)).success, {
    message: 'Enter a valid web address',
  });

const thisYear = new Date().getFullYear();
const wholeNumber = (min: number, max: number) =>
  z
    .string()
    .trim()
    .refine(
      (value) =>
        value === '' || (/^\d+$/.test(value) && Number(value) >= min && Number(value) <= max),
      {
        message: `Enter a whole number from ${min} to ${max}`,
      },
    );

export const basicsTabSchema = z.object({
  legalName: z
    .string()
    .trim()
    .min(2, 'Enter your startup name')
    .max(200, 'Use 200 characters or fewer'),
  entityType: z.string(),
  cinOrLlpin: optionalText(30),
  gstin: optionalText(20),
  dpiitNumber: optionalText(40),
  udyamNumber: optionalText(40),
  foundedYear: wholeNumber(1800, thisYear),
  tagline: optionalText(120),
  description: optionalText(5000),
  sectorId: z.string(),
  subSectorId: z.string(),
  businessType: z.string(),
  stageId: z.string(),
  locationId: z.string(),
  teamSize: wholeNumber(1, 1_000_000),
  website: optionalUrl,
  demoVideoUrl: optionalUrl,
});
export type BasicsTabForm = z.infer<typeof basicsTabSchema>;

export const productSchema = z.object({
  problem: optionalText(5000),
  solution: optionalText(5000),
  uniqueValue: optionalText(5000),
  revenueModel: optionalText(5000),
  pricing: optionalText(5000),
  targetCustomer: optionalText(5000),
  gtmPlan: optionalText(5000),
  trl: z.string(),
});
export type ProductForm = z.infer<typeof productSchema>;

// A market size is typed in crore. Empty is allowed.
const croreText = z
  .string()
  .refine((value) => value.trim() === '' || unitToPaise(value, 'crore') !== null, {
    message: 'Enter an amount in crore, like 1200 or 3.5',
  });

export const marketSchema = z
  .object({
    tam: croreText,
    sam: croreText,
    som: croreText,
    marketSources: optionalText(5000),
    competitors: optionalText(5000),
  })
  .superRefine((market, ctx) => {
    const [tam, sam, som] = [market.tam, market.sam, market.som].map((text) =>
      text.trim() ? unitToPaise(text, 'crore') : null,
    );
    if (sam !== null && tam !== null && sam > tam) {
      ctx.addIssue({
        code: 'custom',
        path: ['sam'],
        message: 'SAM (market you can serve) cannot be more than TAM (total market)',
      });
    }
    if (som !== null && sam !== null && som > sam) {
      ctx.addIssue({
        code: 'custom',
        path: ['som'],
        message: 'SOM (market you can win) cannot be more than SAM (market you can serve)',
      });
    }
    if (som !== null && sam === null && tam !== null && som > tam) {
      ctx.addIssue({
        code: 'custom',
        path: ['som'],
        message: 'SOM (market you can win) cannot be more than TAM (total market)',
      });
    }
  });
export type MarketForm = z.infer<typeof marketSchema>;

export const founderSchema = z.object({
  fullName: z.string().trim().min(1, 'Enter the full name').max(100, 'Use 100 characters or fewer'),
  roleTitle: z
    .string()
    .trim()
    .min(1, 'Enter the role, like CEO')
    .max(100, 'Use 100 characters or fewer'),
  isFullTime: z.boolean(),
  yearsExperience: wholeNumber(0, 80),
  domainYears: wholeNumber(0, 80),
  pastStartupsCount: wholeNumber(0, 100),
  pastExitsCount: wholeNumber(0, 100),
  linkedinUrl: optionalUrl,
  education: z
    .array(
      z.object({
        degree: z
          .string()
          .trim()
          .min(1, 'Enter the degree')
          .max(100, 'Use 100 characters or fewer'),
        institution: z
          .string()
          .trim()
          .min(1, 'Enter the institution')
          .max(100, 'Use 100 characters or fewer'),
        year: z
          .string()
          .trim()
          .regex(/^\d{4}$/, 'Enter a year like 2016')
          .refine((year) => Number(year) >= 1950 && Number(year) <= 2100, {
            message: 'Enter a year from 1950 to 2100',
          }),
      }),
    )
    .max(10, 'At most 10 rows'),
  pastRoles: z
    .array(
      z.object({
        company: z
          .string()
          .trim()
          .min(1, 'Enter the company')
          .max(100, 'Use 100 characters or fewer'),
        title: z.string().trim().min(1, 'Enter the role').max(100, 'Use 100 characters or fewer'),
      }),
    )
    .max(10, 'At most 10 rows'),
  equityPct: z
    .string()
    .trim()
    .refine(
      (value) => value === '' || (/^\d{1,3}(\.\d{1,2})?$/.test(value) && Number(value) <= 100),
      {
        message: 'Enter a percentage from 0 to 100, with 2 decimals at most',
      },
    ),
});
export type FounderForm = z.infer<typeof founderSchema>;
