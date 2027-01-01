import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import type { Founder } from '../../api/startups';
import { Button } from '../../components/ui/Button';
import { Checkbox } from '../../components/ui/Checkbox';
import { Field } from '../../components/ui/Field';
import { FormError } from '../../components/ui/FormError';
import { Input } from '../../components/ui/Input';
import { ApiError } from '../../lib/api';
import { normaliseWebsite } from '../../lib/url';
import { founderSchema, type FounderForm } from './profileSchemas';

const text = (value: number | null | undefined) =>
  value === null || value === undefined ? '' : String(value);
const whole = (value: string) => (value.trim() ? Number(value) : null);

function toForm(founder: Founder | null): FounderForm {
  return {
    fullName: founder?.fullName ?? '',
    roleTitle: founder?.roleTitle ?? '',
    isFullTime: founder?.isFullTime ?? true,
    yearsExperience: text(founder?.yearsExperience),
    domainYears: text(founder?.domainYears),
    pastStartupsCount: text(founder?.pastStartupsCount ?? 0),
    pastExitsCount: text(founder?.pastExitsCount ?? 0),
    linkedinUrl: founder?.linkedinUrl ?? '',
    equityPct: text(founder?.equityPct),
  };
}

type Props = {
  founder: Founder | null; // null: a new founder
  onSave: (body: object) => Promise<unknown>;
  onCancel: () => void;
};

// Add or edit one founder. The server checks that all founders together hold at most 100% equity,
// and its message is shown here.
export function FounderFormCard({ founder, onSave, onCancel }: Props) {
  const [error, setError] = useState('');
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FounderForm>({
    resolver: zodResolver(founderSchema),
    defaultValues: toForm(founder),
  });

  async function submit(values: FounderForm) {
    setError('');
    try {
      await onSave({
        fullName: values.fullName.trim(),
        roleTitle: values.roleTitle.trim(),
        isFullTime: values.isFullTime,
        yearsExperience: whole(values.yearsExperience),
        domainYears: whole(values.domainYears),
        pastStartupsCount: whole(values.pastStartupsCount) ?? 0,
        pastExitsCount: whole(values.pastExitsCount) ?? 0,
        linkedinUrl: normaliseWebsite(values.linkedinUrl) || null,
        equityPct: values.equityPct.trim() ? Number(values.equityPct) : null,
      });
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : 'Something went wrong. Try again.');
    }
  }

  const invalid = (name: keyof FounderForm) => ({ 'aria-invalid': !!errors[name] });
  return (
    <form
      onSubmit={handleSubmit(submit)}
      noValidate
      className="flex flex-col gap-4 rounded-lg border border-line bg-canvas p-4"
    >
      <FormError message={error} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Full name" htmlFor="fullName" error={errors.fullName?.message}>
          <Input id="fullName" {...invalid('fullName')} {...register('fullName')} />
        </Field>
        <Field label="Role" htmlFor="roleTitle" error={errors.roleTitle?.message}>
          <Input
            id="roleTitle"
            placeholder="CEO"
            {...invalid('roleTitle')}
            {...register('roleTitle')}
          />
        </Field>
        <Field label="Equity held (%)" htmlFor="equityPct" error={errors.equityPct?.message}>
          <Input
            id="equityPct"
            inputMode="decimal"
            {...invalid('equityPct')}
            {...register('equityPct')}
          />
        </Field>
        <Field label="LinkedIn" htmlFor="linkedinUrl" error={errors.linkedinUrl?.message}>
          <Input
            id="linkedinUrl"
            placeholder="linkedin.com/in/..."
            {...invalid('linkedinUrl')}
            {...register('linkedinUrl')}
          />
        </Field>
        <Field
          label="Years of experience"
          htmlFor="yearsExperience"
          error={errors.yearsExperience?.message}
        >
          <Input
            id="yearsExperience"
            inputMode="numeric"
            {...invalid('yearsExperience')}
            {...register('yearsExperience')}
          />
        </Field>
        <Field
          label="Years in this field"
          htmlFor="domainYears"
          error={errors.domainYears?.message}
        >
          <Input
            id="domainYears"
            inputMode="numeric"
            {...invalid('domainYears')}
            {...register('domainYears')}
          />
        </Field>
        <Field
          label="Startups built before"
          htmlFor="pastStartupsCount"
          error={errors.pastStartupsCount?.message}
        >
          <Input
            id="pastStartupsCount"
            inputMode="numeric"
            {...invalid('pastStartupsCount')}
            {...register('pastStartupsCount')}
          />
        </Field>
        <Field label="Exits before" htmlFor="pastExitsCount" error={errors.pastExitsCount?.message}>
          <Input
            id="pastExitsCount"
            inputMode="numeric"
            {...invalid('pastExitsCount')}
            {...register('pastExitsCount')}
          />
        </Field>
      </div>
      <Checkbox {...register('isFullTime')}>Works full time on this startup</Checkbox>
      <div className="flex gap-2.5">
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? 'Saving...' : founder ? 'Save founder' : 'Add founder'}
        </Button>
        <Button variant="ghost" onClick={onCancel}>
          Cancel
        </Button>
      </div>
    </form>
  );
}
