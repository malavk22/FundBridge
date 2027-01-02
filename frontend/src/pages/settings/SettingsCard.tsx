import type { ReactNode } from 'react';
import { ApiError } from '../../lib/api';

// A white card with a title row, and a badge on the right when there is one
export function SettingsCard({
  title,
  badge,
  children,
}: {
  title: string;
  badge?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="min-w-0 overflow-hidden rounded-xl border border-line bg-white">
      <div className="flex items-center justify-between gap-3 border-b border-line-soft px-5 py-3.5">
        <h2 className="text-base font-semibold text-ink">{title}</h2>
        {badge}
      </div>
      {children}
    </section>
  );
}

// The small green line after something worked
export function Done({ children }: { children?: ReactNode }) {
  return (
    <p role="status" className="text-sm text-green-ink">
      {children}
    </p>
  );
}

export function errorText(error: unknown) {
  return error instanceof ApiError ? error.message : 'Something went wrong. Try again.';
}
