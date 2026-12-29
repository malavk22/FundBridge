type ScoreBarProps = {
  value: number;
  max?: number;
  // ink for a breakdown, green for lists and feeds
  tone?: 'ink' | 'green';
  // 3px instead of 6px, for the lists inside previews
  thin?: boolean;
};

// Always shown next to the number, so it is hidden from screen readers.
export function ScoreBar({ value, max = 100, tone = 'ink', thin = false }: ScoreBarProps) {
  const percent = Math.min(Math.max((value / max) * 100, 0), 100);
  const shape = thin ? 'h-[3px] rounded-[1px]' : 'h-1.5 rounded-[3px]';
  return (
    <div aria-hidden="true" className={`bg-line-soft ${shape}`}>
      <div
        className={`${shape} ${tone === 'green' ? 'bg-green' : 'bg-ink'}`}
        style={{ width: `${percent}%` }}
      />
    </div>
  );
}
