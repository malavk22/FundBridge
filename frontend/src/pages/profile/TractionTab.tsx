import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { useListChange, useStartupList, type MetricSnapshot } from '../../api/startups';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { ApiError } from '../../lib/api';
import { SectionCard } from './SectionCard';
import type { TabProps } from './tabProps';
import { useReportDirty } from './useReportDirty';
import { monthLabel, nextMonth, operationsFor, problemIn, toRows, type Row } from './tractionRows';
import { VisibilityControl } from './VisibilityControl';

type Props = TabProps & { onRows: (rows: Row[]) => void };

// The list comes first; the table below is only built once it is there, so it starts from saved rows.
export function TractionTab(props: Props) {
  const metrics = useStartupList<MetricSnapshot>(props.orgId, 'metrics');
  if (metrics.isError)
    return (
      <p role="alert" className="text-sm text-danger">
        Could not load the numbers. Reload the page to try again.
      </p>
    );
  if (!metrics.data)
    return (
      <p role="status" className="text-sm text-muted">
        Loading...
      </p>
    );
  return <Table {...props} list={metrics.data} refetch={() => metrics.refetch()} />;
}

type TableProps = Props & {
  list: MetricSnapshot[];
  refetch: () => Promise<{ data?: MetricSnapshot[] }>;
};

function Table({ orgId, profile, canEdit, isOwner, list, refetch, onRows, onDirty }: TableProps) {
  const { create, update, remove } = useListChange(orgId, 'metrics');
  const [saved, setSaved] = useState(() => toRows(list));
  const [rows, setRows] = useState(saved);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [justSaved, setJustSaved] = useState(false);
  const [count, setCount] = useState(0); // for the keys of new rows

  useEffect(() => onRows(rows), [rows, onRows]);
  useReportDirty(onDirty, operationsFor(saved, rows).length > 0);

  function change(key: string, field: 'mrr' | 'customers' | 'burn' | 'month', value: string) {
    setJustSaved(false);
    setRows((current) =>
      current.map((row) => (row.key === key ? { ...row, [field]: value } : row)),
    );
  }

  function addMonth() {
    setJustSaved(false);
    setCount((n) => n + 1);
    setRows((current) => [
      ...current,
      { key: `new-${count}`, month: nextMonth(current), mrr: '', customers: '', burn: '' },
    ]);
  }

  async function onSave() {
    const problem = problemIn(rows);
    if (problem) return setError(problem);
    setError('');
    setSaving(true);
    let failure = '';
    try {
      for (const op of operationsFor(saved, rows)) {
        if (op.kind === 'delete') await remove.mutateAsync(op.id);
        if (op.kind === 'update') await update.mutateAsync({ id: op.id, body: op.body });
        if (op.kind === 'create') await create.mutateAsync(op.body);
      }
    } catch (caught) {
      failure = caught instanceof ApiError ? caught.message : 'Something went wrong. Try again.';
    }
    // Start again from what the server holds, so a half-saved table can never be saved twice
    const fresh = toRows((await refetch()).data ?? list);
    setSaved(fresh);
    setRows(fresh);
    setError(failure && `Some changes were not saved: ${failure} The table shows what is saved.`);
    setJustSaved(!failure);
    setSaving(false);
  }

  return (
    <SectionCard
      id="traction"
      visibility={
        <VisibilityControl orgId={orgId} profile={profile!} section="traction" isOwner={isOwner} />
      }
      error={error}
      saved={justSaved}
      saving={saving}
      canSave={canEdit}
      onSave={onSave}
    >
      <fieldset disabled={!canEdit} className="overflow-x-auto rounded-lg border border-line">
        <table className="w-full min-w-[560px] text-left">
          <thead>
            <tr className="border-b border-line-soft font-mono text-label uppercase tracking-[0.08em] text-muted">
              <th className="px-4 py-3 font-normal">Month</th>
              <th className="px-2 py-3 font-normal">MRR (₹ lakh)</th>
              <th className="px-2 py-3 font-normal">Customers</th>
              <th className="px-2 py-3 font-normal">Burn (₹ lakh)</th>
              <th className="w-10 px-2 py-3">
                <span className="sr-only">Remove</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => {
              const name = row.month ? monthLabel(row.month) : 'new month';
              return (
                <tr key={row.key} className="border-b border-line-soft last:border-b-0">
                  <td className="whitespace-nowrap px-4 py-2.5 font-mono text-sm text-ink">
                    {row.id ? (
                      name
                    ) : (
                      <Input
                        type="month"
                        aria-label="Month of the new row"
                        value={row.month}
                        onChange={(e) => change(row.key, 'month', e.target.value)}
                      />
                    )}
                  </td>
                  {(['mrr', 'customers', 'burn'] as const).map((field) => (
                    <td key={field} className="px-2 py-2.5">
                      <Input
                        inputMode="decimal"
                        aria-label={`${field === 'mrr' ? 'MRR' : field === 'burn' ? 'Burn' : 'Customers'} for ${name}`}
                        value={row[field]}
                        onChange={(e) => change(row.key, field, e.target.value)}
                      />
                    </td>
                  ))}
                  <td className="px-2 py-2.5">
                    <button
                      type="button"
                      aria-label={`Remove ${name}`}
                      onClick={() =>
                        setRows((current) => current.filter((item) => item.key !== row.key))
                      }
                      className="rounded p-1 text-muted hover:text-ink"
                    >
                      <X size={16} aria-hidden="true" />
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <div className="p-4">
          <Button variant="secondary" onClick={addMonth}>
            + Add month
          </Button>
        </div>
      </fieldset>
    </SectionCard>
  );
}
