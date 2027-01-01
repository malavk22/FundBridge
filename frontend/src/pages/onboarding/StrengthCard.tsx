import { Check } from 'lucide-react';
import { ScoreBar } from '../../components/ui/ScoreBar';

export type StrengthItem = { label: string; done: boolean };

// "Profile strength": the completeness figure from the server and what is still open.
export function StrengthCard({
  value,
  items,
  note,
}: {
  value: number;
  items: StrengthItem[];
  note: string;
}) {
  return (
    <aside className="rounded-xl border border-line bg-white p-6">
      <p className="font-mono text-label uppercase tracking-[0.08em] text-muted">
        Profile strength
      </p>
      <p className="mt-3 flex items-baseline gap-2 text-ink">
        <span className="text-[56px] font-light leading-none tracking-[-0.04em]">
          {Math.round(value)}
        </span>
        <span className="font-mono text-[13px] text-muted">/ 100</span>
      </p>
      <div className="mb-4 mt-3.5">
        <ScoreBar value={value} tone="green" size="slim" />
      </div>
      <ul>
        {items.map((item) => (
          <li
            key={item.label}
            className={`flex items-center gap-2.5 border-t border-line-soft py-3.5 text-sm ${
              item.done ? 'text-ink' : 'text-muted'
            }`}
          >
            {item.done ? (
              <Check size={14} aria-label="Done" className="text-green-ink" />
            ) : (
              <span
                aria-label="Not done"
                className="ml-1 inline-block h-2 w-2 rounded-full border border-field"
              />
            )}
            {item.label}
          </li>
        ))}
      </ul>
      <p className="mt-2 text-[13px] leading-[1.55]">{note}</p>
    </aside>
  );
}
