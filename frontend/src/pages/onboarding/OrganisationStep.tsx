import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useLocations } from '../../api/lookups';
import { useCreateOrg } from '../../api/orgs';
import { useAuth } from '../../auth/AuthContext';
import { Button } from '../../components/ui/Button';
import { Field } from '../../components/ui/Field';
import { FormError } from '../../components/ui/FormError';
import { Input } from '../../components/ui/Input';
import { Select } from '../../components/ui/Select';
import { ApiError } from '../../lib/api';
import { normaliseWebsite } from '../../lib/url';
import { organisationSchema } from './onboardingSchemas';
import { StepActions, StepCard } from './StepCard';

type Form = { name: string; website: string; locationId: string };

// Step 1: create the organisation. Joining an existing one is done with the link in the invite email.
export function OrganisationStep({
  isStartup,
  onDone,
}: {
  isStartup: boolean;
  onDone: () => void;
}) {
  const { refreshUser } = useAuth();
  const locations = useLocations();
  const createOrg = useCreateOrg();
  const [formError, setFormError] = useState<string>();
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<Form>({
    resolver: zodResolver(organisationSchema),
    defaultValues: { name: '', website: '', locationId: '' },
  });

  async function onSubmit(values: Form) {
    setFormError(undefined);
    const place = locations.data?.find((location) => location.id === values.locationId);
    const website = normaliseWebsite(values.website);
    try {
      await createOrg.mutateAsync({
        name: values.name,
        ...(website && { website }),
        ...(place && { city: place.city, state: place.state }),
      });
    } catch (error) {
      // Already in an organisation (for example a second tab): carry on with the one they have
      if (!(error instanceof ApiError && error.code === 'ALREADY_IN_ORG')) {
        setFormError(
          error instanceof ApiError ? error.message : 'Something went wrong. Try again.',
        );
        return;
      }
    }
    await refreshUser();
    onDone();
  }

  const noun = isStartup ? 'startup' : 'firm';
  return (
    <StepCard
      label="Step 1 of 3"
      title={isStartup ? 'Set up your startup' : 'Set up your firm'}
      intro={`This is the ${noun} ${isStartup ? 'investors' : 'founders'} will find on FundBridge.`}
    >
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-4">
        <FormError message={formError} />
        <div className="grid gap-4 sm:grid-cols-2">
          <Field
            label={isStartup ? 'Startup name' : 'Firm name'}
            htmlFor="org-name"
            error={errors.name?.message}
          >
            <Input
              id="org-name"
              autoComplete="organization"
              aria-invalid={!!errors.name}
              {...register('name')}
            />
          </Field>
          <Field label="Website" htmlFor="org-website" error={errors.website?.message}>
            <Input
              id="org-website"
              placeholder={isStartup ? 'krishigrid.in' : 'yourfund.in'}
              aria-invalid={!!errors.website}
              {...register('website')}
            />
          </Field>
        </div>
        <Field label="City" htmlFor="org-city">
          <Select id="org-city" {...register('locationId')}>
            <option value="">Choose a city</option>
            {locations.data?.map((location) => (
              <option key={location.id} value={location.id}>
                {location.city}, {location.state}
              </option>
            ))}
          </Select>
        </Field>
        <p className="text-[13px] text-muted">
          Joining a team instead? Open the invite link from your email.
        </p>
        <StepActions>
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? 'Creating...' : 'Continue'}
          </Button>
        </StepActions>
      </form>
    </StepCard>
  );
}
