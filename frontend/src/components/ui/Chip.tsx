import type { ReactNode } from 'react';

type ChipProps = { selected: boolean; onClick: () => void; children: ReactNode };

// A pill you can switch on and off, for choices like Sector or Stage.
export function Chip({ selected, onClick, children }: ChipProps) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={`rounded-full border px-3 py-[7px] text-[13px] transition-colors ${
        selected
          ? 'border-ink bg-ink text-white'
          : 'border-field bg-white text-ink hover:bg-line-soft'
      }`}
    >
      {children}
    </button>
  );
}
