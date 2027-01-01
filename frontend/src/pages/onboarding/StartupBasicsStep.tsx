import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useLocations, useSectors, useStages, type Location } from '../../api/lookups';
import type { PublicOrg } from '../../api/orgs';
import { useSaveStartupBasics, type StartupBasics } from '../../api/startups';
import { Button } from '../../components/ui/Button';
import { Chip } from '../../components/ui/Chip';
import { Field } from '../../components/ui/Field';
import { FormError } from '../../components/ui/FormError';
import { Input } from '../../components/ui/Input';
import { Select } from '../../components/ui/Select';
import { ApiError } from '../../lib/api';
import { startupBasicsSchema, toStartupBasics, type StartupBasicsForm } from './onboardingSchemas';
import { StepActions, StepCard } from './StepCard';

const businessTypes = [
  ['B2B', 'B2B'],
  ['B2C', 'B2C'],
  ['B2B2C', 'B2B2C'],
  ['D2C', 'D2C'],
  ['MARKETPLACE', 'Marketplace'],
  ['SAAS', 'SaaS'],
  ['OTHER', 'Other'],
] as const;

type Props = {
  org: PublicOrg;
  saved: StartupBasics | null;
  onDone: () => void;
  onLater: () => void;
};

function defaultsFor(
  org: PublicOrg,
  saved: StartupBasics | null,
  places: Location[],
): StartupBasicsForm {
  const place = places.find((p) => p.city === org.city && p.state === org.state);
  return {
    legalName: saved?.legalName ?? org.name,
    website: saved?.website ?? org.website ?? '',
    locationId: saved?.locationId ?? place?.id ?? '',
    foundedYear: saved?.foundedYear ? String(saved.foundedYear) : '',
    sectorId: saved?.sectorId ?? '',
    stageId: saved?.stageId ?? '',
    tagline: saved?.tagline ?? '',
    businessType: saved?.businessType ?? '',
  };
}

// Step 2 for a startup: the fields investors see first (screen 03)
export function StartupBasicsStep({ org, saved, onDone, onLater }: Props) {
  const sectors = useSectors().data?.filter((sector) => sector.parentId === null) ?? [];
  const stages = useStages().data ?? [];
  const locations = useLocations().data ?? [];
  const save = useSaveStartupBasics(org.id);
  const [formError, setFormError] = useState<string>();
  const {
    register,
    handleSubmit,
    watch,
    setValue,
    trigger,
    getValues,
    formState: { errors, isSubmitting },
  } = useForm<StartupBasicsForm>({
    resolver: zodResolver(startupBasicsSchema),
    defaultValues: defaultsFor(org, saved, locations),
  });
  const sectorId = watch('sectorId');
  const stageId = watch('stageId');
  const taglineLength = watch('tagline').length;

  async function store(values: StartupBasicsForm, next: () => void) {
    setFormError(undefined);
    try {
      await save.mutateAsync(toStartupBasics(values, saved));
      next();
    } catch (error) {
      setFormError(error instanceof ApiError ? error.message : 'Something went wrong. Try again.');
    }
  }

  // Everything may be half filled here, so only the name and the website are checked
  async function saveLater() {
    const ok = await trigger(['legalName', 'website', 'foundedYear', 'tagline']);
    if (ok) await store(getValues(), onLater);
  }

  const choose = (field: 'sectorId' | 'stageId', id: string) =>
    setValue(field, id, { shouldValidate: true });

  return (
    <StepCard
      label={`Step 2 of 3 · ${org.name}`}
      title="Tell investors the basics"
      intro="This is what investors see first. You can change everything later."
    >
      <form
        onSubmit={handleSubmit((values) => store(values, onDone))}
        noValidate
        className="flex flex-col gap-4"
      >
        <FormError message={formError} />
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Startup name" htmlFor="legalName" error={errors.legalName?.message}>
            <Input id="legalName" aria-invalid={!!errors.legalName} {...register('legalName')} />
          </Field>
          <Field label="Website" htmlFor="website" error={errors.website?.message}>
            <Input
              id="website"
              placeholder="krishigrid.in"
              aria-invalid={!!errors.website}
              {...register('website')}
            />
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
          <Field label="Founded" htmlFor="foundedYear" error={errors.foundedYear?.message}>
            <Input
              id="foundedYear"
              inputMode="numeric"
              maxLength={4}
              placeholder="2024"
              aria-invalid={!!errors.foundedYear}
              {...register('foundedYear')}
            />
          </Field>
        </div>

        <div role="group" aria-labelledby="sector-label">
          <p id="sector-label" className="mb-2 text-[13px] font-medium text-ink">
            Sector
          </p>
          <div className="flex flex-wrap gap-1.5">
            {sectors.map((sector) => (
              <Chip
                key={sector.id}
                selected={sectorId === sector.id}
                onClick={() => choose('sectorId', sector.id)}
              >
                {sector.name}
              </Chip>
            ))}
          </div>
          {errors.sectorId && (
            <p className="mt-1.5 text-xs text-danger">{errors.sectorId.message}</p>
          )}
        </div>

        <div role="group" aria-labelledby="stage-label">
          <p id="stage-label" className="mb-2 text-[13px] font-medium text-ink">
            Stage
          </p>
          <div className="flex flex-wrap gap-1.5">
            {stages.map((stage) => (
              <Chip
                key={stage.id}
                selected={stageId === stage.id}
                onClick={() => choose('stageId', stage.id)}
              >
                {stage.label}
              </Chip>
            ))}
          </div>
          {errors.stageId && <p className="mt-1.5 text-xs text-danger">{errors.stageId.message}</p>}
        </div>

        <div>
          <Field label="One-line pitch" htmlFor="tagline" error={errors.tagline?.message}>
            <Input id="tagline" aria-invalid={!!errors.tagline} {...register('tagline')} />
          </Field>
          <p className="mt-1.5 text-xs text-muted">{taglineLength} / 120 characters</p>
        </div>

        <Field label="Business model" htmlFor="businessType" error={errors.businessType?.message}>
          <Select
            id="businessType"
            aria-invalid={!!errors.businessType}
            aria-describedby={errors.businessType ? 'businessType-error' : undefined}
            {...register('businessType')}
          >
            <option value="">Choose one</option>
            {businessTypes.map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </Select>
        </Field>

        <StepActions>
          <Button variant="ghost" onClick={saveLater} disabled={isSubmitting}>
            Save and finish later
          </Button>
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? 'Saving...' : 'Continue'}
          </Button>
        </StepActions>
      </form>
    </StepCard>
  );
}
