import type { ReactNode } from 'react';

type EmptyStateProps = { title: string; children: ReactNode; action?: ReactNode };

// Shown when a list has nothing in it yet. Says what goes here and gives one next step.
export function EmptyState({ title, children, action }: EmptyStateProps) {
  return (
    <div className="rounded-xl border border-dashed border-field px-2.5 py-[22px] text-center">
      <p className="text-[17px] font-semibold text-ink">{title}</p>
      <p className="mb-3.5 mt-1.5 text-sm">{children}</p>
      {action}
    </div>
  );
}
