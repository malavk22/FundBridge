// Thin black bars, the tallest one fills the height. Decoration only: the number beside it says it all.
export function Sparkline({ values }: { values: number[] }) {
  const max = Math.max(...values, 1);
  return (
    <div aria-hidden="true" className="flex h-9 items-end gap-[3px]">
      {values.map((value, index) => (
        <span
          key={index}
          className="w-[5px] rounded-[1px] bg-ink"
          style={{ height: Math.max((value / max) * 34, 3) }}
        />
      ))}
    </div>
  );
}
