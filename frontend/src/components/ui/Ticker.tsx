type TickerItem = { label: string; value: string; change?: string };

type TickerProps = { items: TickerItem[]; note?: string };

// The black bar above public pages. The numbers are passed in, so the page decides if they are sample or real.
// On a phone it stays on one line and scrolls sideways inside the bar.
export function Ticker({ items, note }: TickerProps) {
  return (
    <div className="bg-ink font-mono text-xs uppercase tracking-[0.04em] text-dark-text">
      <div className="mx-auto flex max-w-site items-center gap-[30px] overflow-x-auto whitespace-nowrap px-8 py-[9px] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        <span className="shrink-0 text-green-on-dark">● Live</span>
        {items.map((item) => (
          <span key={item.label} className="shrink-0">
            {item.label} <b className="font-medium text-white">{item.value}</b>{' '}
            {item.change && <span className="text-green-on-dark">▲ {item.change}</span>}
          </span>
        ))}
        {note && <span className="ml-auto shrink-0 text-dark-faint">{note}</span>}
      </div>
    </div>
  );
}
