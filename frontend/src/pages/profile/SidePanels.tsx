import { BarChart } from '../../components/ui/BarChart';
import { ScoreBar } from '../../components/ui/ScoreBar';
import { paiseToUnitText, unitToPaise } from '../../lib/money';
import { growthOf, monthLabel, type Row } from './tractionRows';

// Live preview: the MRR of each month as the table shows it now, saved or not
export function MrrPreview({ rows }: { rows: Row[] }) {
  const points = rows
    .filter((row) => row.mrr.trim() && unitToPaise(row.mrr, 'lakh') !== null)
    .sort((a, b) => a.month.localeCompare(b.month))
    .map((row) => ({
      label: monthLabel(row.month).slice(0, 3),
      // A lakh value is small, so a number is exact enough for the height of a bar
      value: Number(paiseToUnitText(unitToPaise(row.mrr, 'lakh')!, 'lakh')),
    }));
  const growth = growthOf(rows);
  return (
    <div className="rounded-xl border border-line bg-white">
      <h2 className="border-b border-line-soft px-5 py-4 text-[17px] font-semibold text-ink">
        Live preview
      </h2>
      <div className="p-5">
        <div className="mb-3 flex items-center justify-between font-mono text-label uppercase tracking-[0.08em] text-muted">
          <span>MRR by month (₹ lakh)</span>
          {growth && <span className="text-green-ink">{growth}</span>}
        </div>
        {points.length > 0 ? (
          <BarChart data={points} height={150} showValues={false} />
        ) : (
          <p className="text-sm">Add the MRR of a few months to see the chart.</p>
        )}
      </div>
    </div>
  );
}

export function CompletenessCard({ value }: { value: number }) {
  return (
    <div className="rounded-xl border border-line bg-white p-5">
      <p className="font-mono text-label uppercase tracking-[0.08em] text-muted">
        Profile completeness
      </p>
      <p className="mt-3 flex items-baseline gap-2 text-ink">
        <span className="text-[56px] font-light leading-none tracking-[-0.04em]">
          {Math.round(value)}
        </span>
        <span className="font-mono text-[13px] text-muted">/ 100</span>
      </p>
      <div className="my-3.5">
        <ScoreBar value={value} tone="green" size="slim" />
      </div>
      <p className="text-[13px] leading-[1.55]">
        Complete profiles rank higher in investor searches.
      </p>
    </div>
  );
}
