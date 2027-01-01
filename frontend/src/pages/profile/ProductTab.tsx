import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useSaveStartupProduct, type StartupProduct } from '../../api/startups';
import { Field } from '../../components/ui/Field';
import { Select } from '../../components/ui/Select';
import { Textarea } from '../../components/ui/Textarea';
import { ApiError } from '../../lib/api';
import { productSchema, type ProductForm } from './profileSchemas';
import { SectionCard } from './SectionCard';
import type { TabProps } from './tabProps';
import { useReportDirty } from './useReportDirty';

const texts = [
  ['problem', 'The problem'],
  ['solution', 'Your solution'],
  ['uniqueValue', 'What makes it different'],
  ['targetCustomer', 'Who buys it'],
  ['revenueModel', 'How you earn'],
  ['pricing', 'Pricing'],
  ['gtmPlan', 'How you reach customers'],
] as const;

const toForm = (product: StartupProduct | null): ProductForm => ({
  problem: product?.problem ?? '',
  solution: product?.solution ?? '',
  uniqueValue: product?.uniqueValue ?? '',
  revenueModel: product?.revenueModel ?? '',
  pricing: product?.pricing ?? '',
  targetCustomer: product?.targetCustomer ?? '',
  gtmPlan: product?.gtmPlan ?? '',
  trl: product?.trl ? String(product.trl) : '',
});

const trlLevels = [
  'Basic idea',
  'Concept formed',
  'Proof of concept',
  'Tested in a lab',
  'Tested in a real setting',
  'Prototype in a real setting',
  'Working system shown',
  'System complete and tested',
  'Proven in real use',
];

export function ProductTab({ orgId, profile, canEdit, onDirty }: TabProps) {
  const save = useSaveStartupProduct(orgId);
  const [error, setError] = useState('');
  const [savedOnce, setSavedOnce] = useState(false);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isDirty, isSubmitting },
  } = useForm<ProductForm>({
    resolver: zodResolver(productSchema),
    defaultValues: toForm(profile?.product ?? null),
  });

  useReportDirty(onDirty, isDirty);

  async function onSave(values: ProductForm) {
    setError('');
    const body: Record<string, string | number | null> = {};
    for (const [name] of texts) body[name] = values[name].trim() || null;
    body.trl = values.trl ? Number(values.trl) : null;
    try {
      await save.mutateAsync(body);
      reset(values);
      setSavedOnce(true);
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : 'Something went wrong. Try again.');
    }
  }

  return (
    <SectionCard
      id="product"
      error={error}
      saved={savedOnce && !isDirty}
      saving={isSubmitting}
      canSave={canEdit}
      onSave={handleSubmit(onSave)}
    >
      <form onSubmit={handleSubmit(onSave)} noValidate>
        <fieldset disabled={!canEdit} className="flex flex-col gap-5">
          {texts.map(([name, label]) => (
            <Field key={name} label={label} htmlFor={name} error={errors[name]?.message}>
              <Textarea id={name} rows={3} aria-invalid={!!errors[name]} {...register(name)} />
            </Field>
          ))}
          <Field label="How far along is the product" htmlFor="trl">
            <Select id="trl" {...register('trl')}>
              <option value="">Choose one</option>
              {trlLevels.map((label, index) => (
                <option key={label} value={index + 1}>
                  Level {index + 1}: {label}
                </option>
              ))}
            </Select>
          </Field>
        </fieldset>
      </form>
    </SectionCard>
  );
}
