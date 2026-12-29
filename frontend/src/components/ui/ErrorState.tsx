import type { ReactNode } from 'react';

type ErrorStateProps = { title: string; children: ReactNode; action?: ReactNode };

// Shown when a request fails. Says what broke, what is safe, and how to retry.
export function ErrorState({ title, children, action }: ErrorStateProps) {
  return (
    <div role="alert" className="rounded-xl border border-danger-line bg-danger-wash p-4">
      <p className="text-[15px] font-semibold text-danger">{title}</p>
      <p className="mb-3 mt-1 text-[13px]">{children}</p>
      {action}
    </div>
  );
}
