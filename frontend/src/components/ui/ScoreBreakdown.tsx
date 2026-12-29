import { ScoreBar } from './ScoreBar';

type ScoreRow = { label: string; score: number; max: number };

// One row per part of a match score: label, bar and "22 / 25".
export function ScoreBreakdown({
  rows,
  labelWidth = 80,
}: {
  rows: ScoreRow[];
  labelWidth?: number;
}) {
  return (
    <div>
      {rows.map((row) => (
        <div key={row.label} className="flex items-center gap-2.5 py-1.5">
          <span className="shrink-0 text-[13px] text-ink" style={{ width: labelWidth }}>
            {row.label}
          </span>
          <div className="flex-1">
            <ScoreBar value={row.score} max={row.max} />
          </div>
          <span className="font-mono text-[11px] text-ink">
            {row.score}/{row.max}
          </span>
        </div>
      ))}
    </div>
  );
}
