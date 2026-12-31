import { z } from 'zod';
import { paiseSchema } from '../../lib/money.js';

// No .default() anywhere here: PATCH uses .partial(), and a default would reset the field on every edit.
const text = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .nullish()
    .transform((value) => value || null);
const amount = paiseSchema.refine((paise) => paise > 0n, 'Amount must be more than zero');
const day = z.iso
  .date()
  .nullish()
  .transform((value) => (value ? new Date(`${value}T00:00:00.000Z`) : null));

export const roundSchema = z.strictObject({
  amountPaise: amount,
  instrument: z.enum(['EQUITY', 'SAFE', 'CONVERTIBLE_NOTE', 'DEBT', 'GRANT']),
  preMoneyPaise: paiseSchema.nullish().transform((value) => value ?? null),
  minTicketPaise: amount,
  closeDate: day,
  milestones: text(5000),
  exitRoute: text(2000),
});

export const patchRoundSchema = roundSchema
  .partial()
  .refine((body) => Object.keys(body).length > 0, { message: 'Send at least one field' });

export const fundUsageCategories = [
  'PRODUCT',
  'HIRING',
  'MARKETING',
  'OPERATIONS',
  'CAPEX',
  'OTHER',
] as const;

// Each category once, and the percentages add up to exactly 100 (worked out in hundredths, so 33.33 + 66.67 is fine)
export const fundUsageSchema = z
  .strictObject({
    items: z
      .array(
        z.strictObject({
          category: z.enum(fundUsageCategories),
          pct: z
            .number()
            .min(0.01)
            .max(100)
            .refine((pct) => Math.abs(pct * 100 - Math.round(pct * 100)) < 1e-6, {
              message: 'Use at most 2 decimal places',
            }),
        }),
      )
      .min(1)
      .max(fundUsageCategories.length),
  })
  .superRefine(({ items }, ctx) => {
    const categories = items.map((item) => item.category);
    if (new Set(categories).size !== categories.length) {
      ctx.addIssue({ code: 'custom', path: ['items'], message: 'Use each category only once' });
    }
    const hundredths = items.reduce((sum, item) => sum + Math.round(item.pct * 100), 0);
    if (hundredths !== 10000) {
      const now = hundredths / 100;
      const message = `Use of funds must add up to exactly 100% (it adds up to ${now}%)`;
      ctx.addIssue({ code: 'custom', path: ['items'], message });
    }
  });

export type RoundInput = z.output<typeof roundSchema>;
