import { useStartupList, type MetricSnapshot } from '../../api/startups';
import { BarChart } from '../../components/ui/BarChart';
import { LockedCard } from '../../components/ui/LockedCard';
import { formatRupees, paiseToUnitText } from '../../lib/money';
import { growthOf, monthLabel, toRows } from '../profile/tractionRows';
import { ListBody, ViewCard } from './ViewCard';

// An outside viewer gets the months without the money fields: they are left out of the answer
type Month = Omit<MetricSnapshot, 'mrrPaise' | 'burnPaise'> & {
  mrrPaise?: string | null;
  burnPaise?: string | null;
};

const count = (value: number | null) => (value === null ? '–' : value.toLocaleString('en-IN'));
const money = (paise?: string | null) => (paise ? formatRupees(BigInt(paise)) : '–');

// The newest numbers and a chart of the last 6 months
export function TractionSection({ orgId }: { orgId: string }) {
  const metrics = useStartupList<Month>(orgId, 'metrics');
  return (
    <ViewCard title="Traction" note="Last 6 months">
      <ListBody query={metrics} empty="No monthly numbers added yet.">
        {(list) => <Numbers months={list} />}
      </ListBody>
    </ViewCard>
  );
}

function Numbers({ months }: { months: Month[] }) {
  const last6 = [...months].sort((a, b) => a.month.localeCompare(b.month)).slice(-6);
  const latest = last6[last6.length - 1];
  const hasMoney = 'mrrPaise' in latest;
  const growth = hasMoney ? growthOf(toRows(last6 as MetricSnapshot[])) : null;
  const bars = last6.flatMap((month) => {
    const label = monthLabel(month.month.slice(0, 7)).slice(0, 3);
    if (!hasMoney) return month.customers === null ? [] : [{ label, value: month.customers }];
    // A lakh value is small, so a number is exact enough for a bar
    const mrr = month.mrrPaise;
    return mrr ? [{ label, value: Number(paiseToUnitText(BigInt(mrr), 'lakh')) }] : [];
  });
  const tiles = [
    ...(hasMoney ? [{ label: 'MRR', value: money(latest.mrrPaise) }] : []),
    { label: 'Customers', value: count(latest.customers) },
    { label: 'Active users', value: count(latest.activeUsers) },
    ...(hasMoney ? [{ label: 'Burn a month', value: money(latest.burnPaise) }] : []),
  ];

  return (
    <>
      <div
        className={`grid grid-cols-2 gap-px border-b border-line-soft bg-line-soft ${hasMoney ? 'xl:grid-cols-4' : ''}`}
      >
        {tiles.map((tile) => (
          <div key={tile.label} className="bg-white px-5 py-4">
            <p className="font-mono text-label uppercase text-muted">{tile.label}</p>
            <p className="mt-2 text-[24px] font-light leading-none tracking-[-0.04em] text-ink sm:text-[32px]">
              {tile.value}
            </p>
          </div>
        ))}
      </div>
      {bars.length > 0 && (
        <div className="p-5">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm font-medium text-ink">
              {hasMoney ? 'MRR by month (₹ lakh)' : 'Customers by month'}
            </p>
            {growth && (
              <span className="font-mono text-[11px] text-muted">{growth} month on month</span>
            )}
          </div>
          <BarChart data={bars} />
        </div>
      )}
      {!hasMoney && (
        <div className="p-5 pt-0">
          <LockedCard title="MRR and burn are locked">
            <span className="font-medium text-ink">Unlocks after connection.</span> Money figures
            are only shown to connected investors.
          </LockedCard>
        </div>
      )}
    </>
  );
}
