import type { ReactNode } from 'react';

type LockedCardProps = { title: string; children: ReactNode; action?: ReactNode };

// Tells the user what is locked, what unlocks it, and how to ask.
export function LockedCard({ title, children, action }: LockedCardProps) {
  return (
    <div className="rounded-xl border border-dashed border-line-dashed bg-white px-5 py-[18px]">
      <h3 className="text-[15px] font-semibold text-ink">{title}</h3>
      <p className={`mt-1.5 text-[13px] leading-[1.55] ${action ? 'mb-3' : ''}`}>{children}</p>
      {action}
    </div>
  );
}
