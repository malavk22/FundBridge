type LiveStripProps = {
  items: { label: string; value: string }[];
  title?: string;
};

// The thin row of live numbers under the app header.
export function LiveStrip({ items, title = 'Live for you' }: LiveStripProps) {
  if (items.length === 0) return null;

  return (
    <div className="border-b border-line bg-white font-mono text-xs uppercase">
      <div className="mx-auto flex max-w-app gap-[26px] px-8 py-2 text-body">
        <span className="text-green-ink">● {title}</span>
        {items.map((item) => (
          <span key={item.label}>
            {item.label} <b className="font-semibold text-ink">{item.value}</b>
          </span>
        ))}
      </div>
    </div>
  );
}
