type ScoreNumberProps = { value: number | string; caption?: string; size?: number };

// A big light number with a small mono caption, like "92" and "MATCH / 100".
export function ScoreNumber({ value, caption, size = 72 }: ScoreNumberProps) {
  return (
    <div>
      <p className="font-light leading-none tracking-[-0.04em] text-ink" style={{ fontSize: size }}>
        {value}
      </p>
      {caption && (
        <span className="font-mono text-[11px] uppercase tracking-[0.06em] text-muted">
          {caption}
        </span>
      )}
    </div>
  );
}
