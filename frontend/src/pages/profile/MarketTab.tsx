import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useSaveStartupMarket, type StartupMarket } from '../../api/startups';
import { Field } from '../../components/ui/Field';
import { Input } from '../../components/ui/Input';
import { Textarea } from '../../components/ui/Textarea';
import { ApiError } from '../../lib/api';
import { amountText, amountToApi } from '../../lib/money';
import { marketSchema, type MarketForm } from './profileSchemas';
import { SectionCard } from './SectionCard';
import type { TabProps } from './tabProps';
import { useReportDirty } from './useReportDirty';

const toForm = (market: StartupMarket | null): MarketForm => ({
  tam: amountText(market?.tamPaise, 'crore'),
  sam: amountText(market?.samPaise, 'crore'),
  som: amountText(market?.somPaise, 'crore'),
  marketSources: market?.marketSources ?? '',
  competitors: market?.competitors ?? '',
});

export function MarketTab({ orgId, profile, canEdit, onDirty }: TabProps) {
  const save = useSaveStartupMarket(orgId);
  const [error, setError] = useState('');
  const [savedOnce, setSavedOnce] = useState(false);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isDirty, isSubmitting },
  } = useForm<MarketForm>({
    resolver: zodResolver(marketSchema),
    defaultValues: toForm(profile?.market ?? null),
  });

  useReportDirty(onDirty, isDirty);

  async function onSave(values: MarketForm) {
    setError('');
    try {
      await save.mutateAsync({
        tamPaise: amountToApi(values.tam, 'crore', profile?.market?.tamPaise),
        samPaise: amountToApi(values.sam, 'crore', profile?.market?.samPaise),
        somPaise: amountToApi(values.som, 'crore', profile?.market?.somPaise),
        marketSources: values.marketSources.trim() || null,
        competitors: values.competitors.trim() || null,
      });
      reset(values);
      setSavedOnce(true);
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : 'Something went wrong. Try again.');
    }
  }

  const sizes = [
    ['tam', 'TAM (₹ crore)', 'Total market'],
    ['sam', 'SAM (₹ crore)', 'Market you can serve'],
    ['som', 'SOM (₹ crore)', 'Market you can win'],
  ] as const;
  return (
    <SectionCard
      id="market"
      error={error}
      saved={savedOnce && !isDirty}
      saving={isSubmitting}
      canSave={canEdit}
      onSave={handleSubmit(onSave)}
    >
      <form onSubmit={handleSubmit(onSave)} noValidate>
        <fieldset disabled={!canEdit} className="flex flex-col gap-5">
          <div className="grid gap-4 sm:grid-cols-3">
            {sizes.map(([name, label, hint]) => (
              <Field
                key={name}
                label={label}
                htmlFor={name}
                hint={hint}
                error={errors[name]?.message}
              >
                <Input
                  id={name}
                  inputMode="decimal"
                  aria-invalid={!!errors[name]}
                  {...register(name)}
                />
              </Field>
            ))}
          </div>
          <Field
            label="Where the numbers come from"
            htmlFor="marketSources"
            error={errors.marketSources?.message}
          >
            <Textarea id="marketSources" rows={3} {...register('marketSources')} />
          </Field>
          <Field label="Competitors" htmlFor="competitors" error={errors.competitors?.message}>
            <Textarea id="competitors" rows={4} {...register('competitors')} />
          </Field>
        </fieldset>
      </form>
    </SectionCard>
  );
}
