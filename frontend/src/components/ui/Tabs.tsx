export type TabItem = { id: string; label: string };

type TabsProps = { items: TabItem[]; value: string; onChange: (id: string) => void };

// Underline tabs for pages and profile sections. The active one has a 2px ink line.
export function Tabs({ items, value, onChange }: TabsProps) {
  return (
    <div role="tablist" className="flex gap-[26px] border-b border-line text-sm">
      {items.map((item) => (
        <button
          key={item.id}
          type="button"
          role="tab"
          aria-selected={item.id === value}
          onClick={() => onChange(item.id)}
          className={`border-b-2 py-2 ${
            item.id === value
              ? 'border-ink font-semibold text-ink'
              : 'border-transparent text-body hover:text-ink'
          }`}
        >
          {item.label}
        </button>
      ))}
    </div>
  );
}
