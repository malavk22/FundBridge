import { z } from 'zod';
import type { StartupBasics } from '../../api/startups';
import { normaliseWebsite } from '../../lib/url';

// The server checks all of this again. These rules give the message next to the field.
const website = z
  .string()
  .refine((value) => value === '' || z.url().safeParse(normaliseWebsite(value)).success, {
    message: 'Enter a valid website, like krishigrid.in',
  });

export const organisationSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Enter a name of at least 2 characters')
    .max(100, 'Use 100 characters or fewer'),
  website,
  locationId: z.string(),
});

const thisYear = new Date().getFullYear();

// "Save and finish later" only needs legalName; "Continue" needs all of this
export const startupBasicsSchema = z.object({
  legalName: z
    .string()
    .trim()
    .min(2, 'Enter your startup name')
    .max(200, 'Use 200 characters or fewer'),
  website,
  locationId: z.string(),
  foundedYear: z
    .string()
    .trim()
    .refine(
      (value) =>
        value === '' ||
        (/^\d{4}$/.test(value) && Number(value) >= 1800 && Number(value) <= thisYear),
      {
        message: `Enter a year between 1800 and ${thisYear}`,
      },
    ),
  sectorId: z.string().min(1, 'Choose a sector'),
  stageId: z.string().min(1, 'Choose a stage'),
  tagline: z.string().trim().max(120, 'Keep it to 120 characters or fewer'),
  businessType: z.string().min(1, 'Please choose a business model'),
});

export type StartupBasicsForm = z.infer<typeof startupBasicsSchema>;

export const investorBasicsSchema = z.object({
  investorType: z.string().min(1, 'Choose the type of investor you are'),
  yearsInvesting: z
    .string()
    .trim()
    .refine((value) => value === '' || (/^\d{1,2}$/.test(value) && Number(value) <= 80), {
      message: 'Enter a whole number of years, 0 to 80',
    }),
  thesis: z.string().trim().max(2000, 'Keep it to 2000 characters or fewer'),
});

export type InvestorBasicsForm = z.infer<typeof investorBasicsSchema>;

const orNull = (value: string) => (value.trim() === '' ? null : value.trim());

// The whole basics section for the PUT. PUT replaces the section, so everything the form does not
// show (registration numbers, description ...) is taken from what is already saved.
export function toStartupBasics(
  form: StartupBasicsForm,
  saved: StartupBasics | null,
): Partial<StartupBasics> & { legalName: string } {
  const sectorChanged = saved?.sectorId !== (orNull(form.sectorId) ?? null);
  const site = normaliseWebsite(form.website);
  return {
    ...saved,
    legalName: form.legalName.trim(),
    website: site || null,
    locationId: orNull(form.locationId),
    foundedYear: form.foundedYear.trim() ? Number(form.foundedYear) : null,
    sectorId: orNull(form.sectorId),
    // a sub-sector belongs to one sector, so it goes when the sector changes
    subSectorId: sectorChanged ? null : (saved?.subSectorId ?? null),
    stageId: orNull(form.stageId),
    tagline: orNull(form.tagline),
    businessType: orNull(form.businessType),
  };
}
