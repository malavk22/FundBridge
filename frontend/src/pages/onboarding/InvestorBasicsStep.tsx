import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import {
  useSaveInvestorProfile,
  type InvestorProfile,
  type InvestorType,
} from '../../api/investors';
import type { PublicOrg } from '../../api/orgs';
import { Button } from '../../components/ui/Button';
import { Chip } from '../../components/ui/Chip';
import { Field } from '../../components/ui/Field';
import { FormError } from '../../components/ui/FormError';
import { Input } from '../../components/ui/Input';
import { Textarea } from '../../components/ui/Textarea';
import { ApiError } from '../../lib/api';
import { investorBasicsSchema, type InvestorBasicsForm } from './onboardingSchemas';
import { StepActions, StepCard } from './StepCard';

const investorTypes: [InvestorType, string][] = [
  ['ANGEL', 'Angel'],
  ['ANGEL_NETWORK', 'Angel network'],
  ['VC_FUND', 'VC fund'],
  ['CVC', 'Corporate VC'],
  ['FAMILY_OFFICE', 'Family office'],
  ['CSR_FUND', 'CSR fund'],
  ['GOVT_SCHEME', 'Government scheme'],
  ['DEBT_LENDER', 'Debt lender'],
  ['INCUBATOR', 'Incubator'],
];

type Props = {
  org: PublicOrg;
  saved: InvestorProfile | null;
  onDone: () => void;
  onLater: () => void;
};

// PUT replaces the whole profile, so what this step does not show is sent back as it was saved.
// preferences have their own route, the others are answers only.
function toBody(form: InvestorBasicsForm, saved: InvestorProfile | null) {
  const rest: Record<string, unknown> = { ...saved };
  delete rest.id;
  delete rest.preferences;
  delete rest.completenessPct;
  return {
    ...rest,
    investorType: form.investorType as InvestorType,
    yearsInvesting: form.yearsInvesting.trim() ? Number(form.yearsInvesting) : null,
    thesis: form.thesis.trim() || null,
  };
}

// Step 2 for an investor: who they are and what they look for. The rest is on the edit page.
export function InvestorBasicsStep({ org, saved, onDone, onLater }: Props) {
  const save = useSaveInvestorProfile(org.id);
  const [formError, setFormError] = useState<string>();
  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<InvestorBasicsForm>({
    resolver: zodResolver(investorBasicsSchema),
    defaultValues: {
      investorType: saved?.investorType ?? '',
      yearsInvesting: saved?.yearsInvesting != null ? String(saved.yearsInvesting) : '',
      thesis: saved?.thesis ?? '',
    },
  });
  const investorType = watch('investorType');
  const thesisLength = watch('thesis').length;

  async function store(values: InvestorBasicsForm, next: () => void) {
    setFormError(undefined);
    try {
      await save.mutateAsync(toBody(values, saved));
      next();
    } catch (error) {
      setFormError(error instanceof ApiError ? error.message : 'Something went wrong. Try again.');
    }
  }

  return (
    <StepCard
      label={`Step 2 of 3 · ${org.name}`}
      title="Tell founders who you are"
      intro="This is what founders see first. You can change everything later."
    >
      <form
        onSubmit={handleSubmit((values) => store(values, onDone))}
        noValidate
        className="flex flex-col gap-4"
      >
        <FormError message={formError} />
        <div role="group" aria-labelledby="type-label">
          <p id="type-label" className="mb-2 text-[13px] font-medium text-ink">
            Type of investor
          </p>
          <div className="flex flex-wrap gap-1.5">
            {investorTypes.map(([value, label]) => (
              <Chip
                key={value}
                selected={investorType === value}
                onClick={() => setValue('investorType', value, { shouldValidate: true })}
              >
                {label}
              </Chip>
            ))}
          </div>
          {errors.investorType && (
            <p className="mt-1.5 text-xs text-danger">{errors.investorType.message}</p>
          )}
        </div>
        <Field
          label="Years investing"
          htmlFor="yearsInvesting"
          error={errors.yearsInvesting?.message}
        >
          <Input
            id="yearsInvesting"
            inputMode="numeric"
            maxLength={2}
            aria-invalid={!!errors.yearsInvesting}
            {...register('yearsInvesting')}
          />
        </Field>
        <div>
          <Field label="What you look for" htmlFor="thesis" error={errors.thesis?.message}>
            <Textarea id="thesis" rows={4} aria-invalid={!!errors.thesis} {...register('thesis')} />
          </Field>
          <p className="mt-1.5 text-xs text-muted">{thesisLength} / 2000 characters</p>
        </div>
        <StepActions>
          <Button
            variant="ghost"
            onClick={handleSubmit((values) => store(values, onLater))}
            disabled={isSubmitting}
          >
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
