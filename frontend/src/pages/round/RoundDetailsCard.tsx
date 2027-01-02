import { useState } from 'react';
import { useSaveRound, type Round } from '../../api/rounds';
import { ApiError } from '../../lib/api';
import { FieldInput } from '../profile/FieldInput';
import { bodyOf, emptyValues, problemsIn, valuesOf, type Values } from '../profile/itemForm';
import { SectionCard } from '../profile/SectionCard';
import { useReportDirty } from '../profile/useReportDirty';
import { amountProblems, roundFields } from './roundFields';

type Props = {
  orgId: string;
  round: Round | null; // null: the first save makes a new draft
  canEdit: boolean;
  onDirty: (dirty: boolean) => void;
};

const info = {
  index: 1,
  total: 2,
  label: 'Round details',
  intro: 'How much you are raising, and on what terms.',
};

export function RoundDetailsCard({ orgId, round, canEdit, onDirty }: Props) {
  const save = useSaveRound(orgId);
  const [baseline, setBaseline] = useState<Values>(() =>
    round ? valuesOf(roundFields, round) : emptyValues(roundFields),
  );
  const [values, setValues] = useState<Values>(baseline);
  const [problems, setProblems] = useState<Record<string, string>>({});
  const [error, setError] = useState('');
  const [savedOnce, setSavedOnce] = useState(false);
  const dirty = JSON.stringify(values) !== JSON.stringify(baseline);
  useReportDirty(onDirty, dirty);

  async function onSave() {
    const found = { ...amountProblems(values), ...problemsIn(roundFields, values) };
    setProblems(found);
    if (Object.keys(found).length > 0) return;
    setError('');
    try {
      await save.mutateAsync({ id: round?.id ?? null, body: bodyOf(roundFields, values, round) });
      setBaseline(values);
      setSavedOnce(true);
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : 'Something went wrong. Try again.');
    }
  }

  return (
    <SectionCard
      info={info}
      error={error}
      saved={savedOnce && !dirty}
      saving={save.isPending}
      canSave={canEdit}
      onSave={onSave}
    >
      <fieldset disabled={!canEdit} className="grid gap-4 sm:grid-cols-2">
        {roundFields.map((field) => (
          <FieldInput
            key={field.name}
            idPrefix="round"
            field={field}
            value={values[field.name]}
            problem={problems[field.name]}
            onChange={(name, value) => setValues((current) => ({ ...current, [name]: value }))}
          />
        ))}
      </fieldset>
    </SectionCard>
  );
}
