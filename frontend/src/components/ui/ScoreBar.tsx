type ScoreBarProps = {
  value: number;
  max?: number;
  // ink for a breakdown, green for lists and feeds
  tone?: 'ink' | 'green';
  // thin = 3px (lists inside previews), slim = 4px, md = 6px, lg = 8px (the big match report)
  size?: 'thin' | 'slim' | 'md' | 'lg';
};

const shapes = {
  thin: 'h-[3px] rounded-[1px]',
  slim: 'h-1 rounded-[2px]',
  md: 'h-1.5 rounded-[3px]',
  lg: 'h-2 rounded',
};

// Always shown next to the number, so it is hidden from screen readers.
export function ScoreBar({ value, max = 100, tone = 'ink', size = 'md' }: ScoreBarProps) {
  const percent = Math.min(Math.max((value / max) * 100, 0), 100);
  const shape = shapes[size];
  return (
    <div aria-hidden="true" className={`bg-line-soft ${shape}`}>
      <div
        className={`${shape} ${tone === 'green' ? 'bg-green' : 'bg-ink'}`}
        style={{ width: `${percent}%` }}
      />
    </div>
  );
}
