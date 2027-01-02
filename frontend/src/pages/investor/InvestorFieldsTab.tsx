import { useState, type ReactNode } from 'react';
import { profileBody, useSaveInvestorProfile, type InvestorProfile } from '../../api/investors';
import { ApiError } from '../../lib/api';
import { FieldInput } from '../profile/FieldInput';
import { bodyOf, emptyValues, problemsIn, valuesOf, type Values } from '../profile/itemForm';
import { SectionCard } from '../profile/SectionCard';
import { useReportDirty } from '../profile/useReportDirty';
import { fieldTabs } from './investorFields';
import { infoOf, type InvestorSectionId } from './investorSections';

type Props = {
  id: 'basics' | 'thesis' | 'ticket' | 'process';
  orgId: string;
  profile: InvestorProfile | null;
  canEdit: boolean;
  onDirty: (dirty: boolean) => void;
  // The thesis tab also has preferences, which are saved with the same button
  extra?: { node: ReactNode; dirty: boolean; save: () => Promise<unknown> };
};

// A tab of plain profile fields. PUT replaces the whole profile, so the tab sends the others as saved.
export function InvestorFieldsTab({ id, orgId, profile, canEdit, onDirty, extra }: Props) {
  const { fields, check } = fieldTabs[id];
  const save = useSaveInvestorProfile(orgId);
  const [baseline, setBaseline] = useState<Values>(() =>
    profile ? valuesOf(fields, profile) : emptyValues(fields),
  );
  const [values, setValues] = useState<Values>(baseline);
  const [problems, setProblems] = useState<Record<string, string>>({});
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [savedOnce, setSavedOnce] = useState(false);
  const changed = JSON.stringify(values) !== JSON.stringify(baseline);
  useReportDirty(onDirty, changed || Boolean(extra?.dirty));

  async function onSave() {
    const found = { ...problemsIn(fields, values), ...(check?.(values) ?? {}) };
    setProblems(found);
    if (Object.keys(found).length > 0) return;
    setSaving(true);
    setError('');
    try {
      // The preferences go first: the answer of the profile save then has the score with both in it
      await extra?.save();
      await save.mutateAsync(profileBody(profile, bodyOf(fields, values, profile)));
      setBaseline(values);
      setSavedOnce(true);
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : 'Something went wrong. Try again.');
    }
    setSaving(false);
  }

  const dirty = changed || Boolean(extra?.dirty);
  return (
    <SectionCard
      info={infoOf(id as InvestorSectionId)}
      error={error}
      saved={savedOnce && !dirty}
      saving={saving}
      canSave={canEdit}
      onSave={onSave}
    >
      <form onSubmit={(event) => event.preventDefault()} noValidate>
        <fieldset disabled={!canEdit} className="flex flex-col gap-5">
          {/* The ticks go in their own rows, so the inputs above line up */}
          {[
            fields.filter((f) => f.kind !== 'checkbox'),
            fields.filter((f) => f.kind === 'checkbox'),
          ].map(
            (group, index) =>
              group.length > 0 && (
                <div
                  key={index}
                  className={index === 0 ? 'grid gap-4 sm:grid-cols-2' : 'flex flex-col gap-3'}
                >
                  {group.map((field) => (
                    <FieldInput
                      key={field.name}
                      idPrefix={`investor-${id}`}
                      field={field}
                      value={values[field.name]}
                      problem={problems[field.name]}
                      onChange={(name, value) =>
                        setValues((current) => ({ ...current, [name]: value }))
                      }
                    />
                  ))}
                </div>
              ),
          )}
          {extra?.node}
        </fieldset>
      </form>
    </SectionCard>
  );
}
