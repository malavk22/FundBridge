import { useState } from 'react';
import { useSaveFundUsage, type Round } from '../../api/rounds';
import { Input } from '../../components/ui/Input';
import { ApiError } from '../../lib/api';
import { usageColors } from '../../lib/colors';
import { SectionCard } from '../profile/SectionCard';
import { useReportDirty } from '../profile/useReportDirty';
import {
  hundredths,
  totalLine,
  usageCategories,
  usageItems,
  usageTotal,
  usageValues,
} from './fundUsage';
import { FundUsagePie } from './FundUsagePie';

type Props = {
  orgId: string;
  round: Round | null; // null: the details are not saved yet
  canEdit: boolean;
  onDirty: (dirty: boolean) => void;
};

const info = {
  index: 2,
  total: 2,
  label: 'Use of funds',
  intro: 'How you will spend the money. The parts must add up to 100%.',
};

export function FundUsageCard({ orgId, round, canEdit, onDirty }: Props) {
  const save = useSaveFundUsage(orgId);
  const [baseline, setBaseline] = useState(() => usageValues(round?.fundUsage ?? []));
  const [values, setValues] = useState(baseline);
  const [error, setError] = useState('');
  const [savedOnce, setSavedOnce] = useState(false);
  const dirty = JSON.stringify(values) !== JSON.stringify(baseline);
  useReportDirty(onDirty, dirty);
  const total = usageTotal(values);

  async function onSave() {
    if (!round) return;
    if (usageCategories.some(({ id }) => hundredths(values[id]) === null)) {
      return setError('Use numbers like 25 or 12.5, with 2 decimals at most.');
    }
    if (total !== 10000) return setError(`The parts must add up to 100%. ${totalLine(total)}`);
    setError('');
    try {
      await save.mutateAsync({ id: round.id, items: usageItems(values) });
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
      canSave={canEdit && round !== null}
      onSave={onSave}
    >
      <div className="grid items-center gap-6 sm:grid-cols-2">
        <fieldset disabled={!canEdit} className="flex flex-col gap-2.5 sm:max-w-[320px]">
          {usageCategories.map(({ id, label }) => (
            <div key={id} className="flex items-center gap-3">
              <span
                aria-hidden="true"
                className="h-3 w-3 shrink-0 rounded-sm"
                style={{ backgroundColor: usageColors[id] }}
              />
              <label htmlFor={`usage-${id}`} className="flex-1 text-sm text-ink">
                {label}
              </label>
              <Input
                id={`usage-${id}`}
                className="!w-24 text-right font-mono"
                inputMode="decimal"
                placeholder="0"
                value={values[id]}
                aria-invalid={hundredths(values[id]) === null}
                onChange={(event) => {
                  const text = event.target.value;
                  setValues((current) => ({ ...current, [id]: text }));
                }}
              />
              <span className="font-mono text-[13px] text-muted">%</span>
            </div>
          ))}
        </fieldset>
        <FundUsagePie values={values} total={total} />
      </div>
      <p
        role="status"
        className={`font-mono text-[13px] ${total > 10000 ? 'text-danger' : 'text-ink'}`}
      >
        {totalLine(total)}
      </p>
      {!round && <p className="text-sm">Save the round details first, then save this split.</p>}
    </SectionCard>
  );
}
