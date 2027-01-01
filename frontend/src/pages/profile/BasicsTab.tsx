import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useLocations, useSectors, useStages } from '../../api/lookups';
import { useSaveStartupBasics, type StartupBasics } from '../../api/startups';
import { Chip } from '../../components/ui/Chip';
import { Field } from '../../components/ui/Field';
import { Input } from '../../components/ui/Input';
import { Select } from '../../components/ui/Select';
import { Textarea } from '../../components/ui/Textarea';
import { ApiError } from '../../lib/api';
import { normaliseWebsite } from '../../lib/url';
import { basicsTabSchema, type BasicsTabForm } from './profileSchemas';
import { SectionCard } from './SectionCard';
import type { TabProps } from './tabProps';
import { VisibilityControl } from './VisibilityControl';

const entityTypes = [
  ['PVT_LTD', 'Private limited'],
  ['LLP', 'LLP'],
  ['PARTNERSHIP', 'Partnership'],
  ['PROPRIETORSHIP', 'Proprietorship'],
  ['SECTION_8', 'Section 8 company'],
  ['TRUST_SOCIETY', 'Trust or society'],
  ['INDIVIDUAL', 'Individual'],
];
const businessTypes = [
  ['B2B', 'B2B'],
  ['B2C', 'B2C'],
  ['B2B2C', 'B2B2C'],
  ['D2C', 'D2C'],
  ['MARKETPLACE', 'Marketplace'],
  ['SAAS', 'SaaS'],
  ['OTHER', 'Other'],
];

const toForm = (basics: StartupBasics | null, fallbackName: string): BasicsTabForm => ({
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
function toBody(form: BasicsTabForm): StartupBasics {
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

export function BasicsTab({ orgId, orgName, profile, canEdit, isOwner }: TabProps) {
  const sectors = useSectors().data ?? [];
  const stages = useStages().data ?? [];
  const locations = useLocations().data ?? [];
  const save = useSaveStartupBasics(orgId);
  const [error, setError] = useState('');
  const {
    register,
    handleSubmit,
    watch,
    setValue,
    reset,
    formState: { errors, isDirty, isSubmitting },
  } = useForm<BasicsTabForm>({
    resolver: zodResolver(basicsTabSchema),
    defaultValues: toForm(profile?.basics ?? null, orgName),
  });
  const [savedOnce, setSavedOnce] = useState(false);
  const sectorId = watch('sectorId');
  const stageId = watch('stageId');
  const mainSectors = sectors.filter((sector) => sector.parentId === null);
  const subSectors = sectors.filter((sector) => sector.parentId === sectorId);

  async function onSave(values: BasicsTabForm) {
    setError('');
    try {
      await save.mutateAsync(toBody(values));
      reset(values);
      setSavedOnce(true);
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : 'Something went wrong. Try again.');
    }
  }

  function chooseSector(id: string) {
    setValue('sectorId', id, { shouldDirty: true });
    setValue('subSectorId', '', { shouldDirty: true }); // a sub-sector belongs to one sector
  }

  const field = (name: keyof BasicsTabForm) => ({
    ...register(name),
    'aria-invalid': !!errors[name],
  });
  return (
    <SectionCard
      id="basics"
      visibility={
        profile && (
          <VisibilityControl orgId={orgId} profile={profile} section="basics" isOwner={isOwner} />
        )
      }
      error={error}
      saved={savedOnce && !isDirty}
      saving={isSubmitting}
      canSave={canEdit}
      onSave={handleSubmit(onSave)}
    >
      <form onSubmit={handleSubmit(onSave)} noValidate>
        <fieldset disabled={!canEdit} className="flex flex-col gap-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Startup name" htmlFor="legalName" error={errors.legalName?.message}>
              <Input id="legalName" {...field('legalName')} />
            </Field>
            <Field label="Type of company" htmlFor="entityType">
              <Select id="entityType" {...register('entityType')}>
                <option value="">Choose one</option>
                {entityTypes.map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Website" htmlFor="website" error={errors.website?.message}>
              <Input id="website" placeholder="krishigrid.in" {...field('website')} />
            </Field>
            <Field label="Demo video" htmlFor="demoVideoUrl" error={errors.demoVideoUrl?.message}>
              <Input id="demoVideoUrl" placeholder="youtube.com/..." {...field('demoVideoUrl')} />
            </Field>
            <Field label="City" htmlFor="locationId">
              <Select id="locationId" {...register('locationId')}>
                <option value="">Choose a city</option>
                {locations.map((place) => (
                  <option key={place.id} value={place.id}>
                    {place.city}, {place.state}
                  </option>
                ))}
              </Select>
            </Field>
            <div className="grid grid-cols-2 gap-4">
              <Field label="Founded" htmlFor="foundedYear" error={errors.foundedYear?.message}>
                <Input
                  id="foundedYear"
                  inputMode="numeric"
                  maxLength={4}
                  placeholder="2024"
                  {...field('foundedYear')}
                />
              </Field>
              <Field label="Team size" htmlFor="teamSize" error={errors.teamSize?.message}>
                <Input id="teamSize" inputMode="numeric" {...field('teamSize')} />
              </Field>
            </div>
          </div>

          <div role="group" aria-labelledby="sector-label">
            <p id="sector-label" className="mb-2 text-[13px] font-medium text-ink">
              Sector
            </p>
            <div className="flex flex-wrap gap-1.5">
              {mainSectors.map((sector) => (
                <Chip
                  key={sector.id}
                  selected={sectorId === sector.id}
                  onClick={() => chooseSector(sector.id)}
                >
                  {sector.name}
                </Chip>
              ))}
            </div>
          </div>
          {subSectors.length > 0 && (
            <Field label="Sub-sector" htmlFor="subSectorId">
              <Select id="subSectorId" {...register('subSectorId')}>
                <option value="">Choose one</option>
                {subSectors.map((sector) => (
                  <option key={sector.id} value={sector.id}>
                    {sector.name}
                  </option>
                ))}
              </Select>
            </Field>
          )}

          <div role="group" aria-labelledby="stage-label">
            <p id="stage-label" className="mb-2 text-[13px] font-medium text-ink">
              Stage
            </p>
            <div className="flex flex-wrap gap-1.5">
              {stages.map((stage) => (
                <Chip
                  key={stage.id}
                  selected={stageId === stage.id}
                  onClick={() => setValue('stageId', stage.id, { shouldDirty: true })}
                >
                  {stage.label}
                </Chip>
              ))}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Business model" htmlFor="businessType">
              <Select id="businessType" {...register('businessType')}>
                <option value="">Choose one</option>
                {businessTypes.map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </Select>
            </Field>
          </div>
          <Field label="One-line pitch" htmlFor="tagline" error={errors.tagline?.message}>
            <Input id="tagline" {...field('tagline')} />
          </Field>
          <p className="-mt-3 text-xs text-muted">{watch('tagline').length} / 120 characters</p>
          <Field
            label="About the startup"
            htmlFor="description"
            error={errors.description?.message}
          >
            <Textarea id="description" rows={5} {...field('description')} />
          </Field>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="CIN or LLPIN" htmlFor="cinOrLlpin" error={errors.cinOrLlpin?.message}>
              <Input id="cinOrLlpin" {...field('cinOrLlpin')} />
            </Field>
            <Field label="GSTIN" htmlFor="gstin" error={errors.gstin?.message}>
              <Input id="gstin" {...field('gstin')} />
            </Field>
            <Field label="DPIIT number" htmlFor="dpiitNumber" error={errors.dpiitNumber?.message}>
              <Input id="dpiitNumber" {...field('dpiitNumber')} />
            </Field>
            <Field label="Udyam number" htmlFor="udyamNumber" error={errors.udyamNumber?.message}>
              <Input id="udyamNumber" {...field('udyamNumber')} />
            </Field>
          </div>
        </fieldset>
      </form>
    </SectionCard>
  );
}
