import type { ReactNode } from 'react';
import { ScoreBreakdown } from './ScoreBreakdown';
import { ScoreNumber } from './ScoreNumber';

type BestFitCardProps = {
  name: string;
  badge?: ReactNode;
  subtitle: string;
  facts: { label: string; value: string }[];
  rows: { label: string; score: number; max: number }[];
  score: number;
  action: ReactNode;
};

// The "best fit this week" card at the top of the discover page.
export function BestFitCard({
  name,
  badge,
  subtitle,
  facts,
  rows,
  score,
  action,
}: BestFitCardProps) {
  return (
    <div className="flex items-center gap-[30px] rounded-xl border border-line bg-white px-6 py-[22px]">
      <div className="min-w-0 flex-[1.1]">
        <p className="font-mono text-label uppercase tracking-[0.1em] text-green-ink">
          ● Best fit this week
        </p>
        <div className="mt-2 flex items-center gap-2.5">
          <h3 className="text-[28px] font-medium tracking-[-0.02em] text-ink">{name}</h3>
          {badge}
        </div>
        <p className="mt-1 text-sm">{subtitle}</p>
        <div className="mt-4 flex gap-7">
          {facts.map((fact) => (
            <div key={fact.label}>
              <p className="font-mono text-[10px] uppercase text-muted">{fact.label}</p>
              <p className="mt-1 text-xl text-ink">{fact.value}</p>
            </div>
          ))}
        </div>
      </div>
      <div className="min-w-0 flex-1">
        <ScoreBreakdown rows={rows} labelWidth={110} />
      </div>
      <div className="flex flex-col items-center gap-3">
        <ScoreNumber value={score} caption="Match / 100" size={96} />
        {action}
      </div>
    </div>
  );
}
