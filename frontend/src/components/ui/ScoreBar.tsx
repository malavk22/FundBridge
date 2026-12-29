type ScoreBarProps = {
  value: number;
  max?: number;
  // ink for a breakdown, green for lists and feeds
  tone?: 'ink' | 'green';
};

// Always shown next to the number, so it is hidden from screen readers.
export function ScoreBar({ value, max = 100, tone = 'ink' }: ScoreBarProps) {
  const percent = Math.min(Math.max((value / max) * 100, 0), 100);
  return (
    <div aria-hidden="true" className="h-1.5 rounded-[3px] bg-line-soft">
      <div
        className={`h-1.5 rounded-[3px] ${tone === 'green' ? 'bg-green' : 'bg-ink'}`}
        style={{ width: `${percent}%` }}
      />
    </div>
  );
}
