import type { StartupBasics } from '../../api/startups';
import { normaliseWebsite } from '../../lib/url';
import type { BasicsTabForm } from './profileSchemas';

export const entityTypes = [
  ['PVT_LTD', 'Private limited'],
  ['LLP', 'LLP'],
  ['PARTNERSHIP', 'Partnership'],
  ['PROPRIETORSHIP', 'Proprietorship'],
  ['SECTION_8', 'Section 8 company'],
  ['TRUST_SOCIETY', 'Trust or society'],
  ['INDIVIDUAL', 'Individual'],
];
export const businessTypes = [
  ['B2B', 'B2B'],
  ['B2C', 'B2C'],
  ['B2B2C', 'B2B2C'],
  ['D2C', 'D2C'],
  ['MARKETPLACE', 'Marketplace'],
  ['SAAS', 'SaaS'],
  ['OTHER', 'Other'],
];

export const toForm = (basics: StartupBasics | null, fallbackName: string): BasicsTabForm => ({
  legalName: basics?.legalName ?? fallbackName,
  entityType: basics?.entityType ?? '',
  cinOrLlpin: basics?.cinOrLlpin ?? '',
  gstin: basics?.gstin ?? '',
  dpiitNumber: basics?.dpiitNumber ?? '',
  udyamNumber: basics?.udyamNumber ?? '',
  foundedYear: basics?.foundedYear ? String(basics.foundedYear) : '',
  tagline: basics?.tagline ?? '',
  description: basics?.description ?? '',
  sectorId: basics?.sectorId ?? '',
  subSectorId: basics?.subSectorId ?? '',
  businessType: basics?.businessType ?? '',
  stageId: basics?.stageId ?? '',
  locationId: basics?.locationId ?? '',
  teamSize: basics?.teamSize ? String(basics.teamSize) : '',
  website: basics?.website ?? '',
  demoVideoUrl: basics?.demoVideoUrl ?? '',
});

const orNull = (value: string) => value.trim() || null;

// The whole section: PUT replaces it, and this form shows every field of it
export function toBody(form: BasicsTabForm): StartupBasics {
  return {
    legalName: form.legalName.trim(),
    entityType: orNull(form.entityType),
    cinOrLlpin: orNull(form.cinOrLlpin),
    gstin: orNull(form.gstin),
    dpiitNumber: orNull(form.dpiitNumber),
    udyamNumber: orNull(form.udyamNumber),
    foundedYear: form.foundedYear.trim() ? Number(form.foundedYear) : null,
    tagline: orNull(form.tagline),
    description: orNull(form.description),
    sectorId: orNull(form.sectorId),
    subSectorId: orNull(form.subSectorId),
    businessType: orNull(form.businessType),
    stageId: orNull(form.stageId),
    locationId: orNull(form.locationId),
    teamSize: form.teamSize.trim() ? Number(form.teamSize) : null,
    website: normaliseWebsite(form.website) || null,
    demoVideoUrl: normaliseWebsite(form.demoVideoUrl) || null,
  };
}
