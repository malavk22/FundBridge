import type { TabItem } from './Tabs';

type SegmentedControlProps = { items: TabItem[]; value: string; onChange: (id: string) => void };

// A small switch between a few views, like Incoming and Outgoing. The active one is black.
export function SegmentedControl({ items, value, onChange }: SegmentedControlProps) {
  return (
    <div role="tablist" className="inline-flex rounded-md border border-field p-[3px]">
      {items.map((item) => (
        <button
          key={item.id}
          type="button"
          role="tab"
          aria-selected={item.id === value}
          onClick={() => onChange(item.id)}
          className={`rounded-[6px] px-3 py-[7px] text-[13px] ${
            item.id === value ? 'bg-ink text-white' : 'text-ink hover:bg-line-soft'
          }`}
        >
          {item.label}
        </button>
      ))}
    </div>
  );
}
