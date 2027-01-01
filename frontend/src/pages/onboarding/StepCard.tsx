import type { ReactNode } from 'react';

type StepCardProps = { label: string; title: string; intro: string; children: ReactNode };

// The white card all three steps share: small label, big title, one line, then the form.
export function StepCard({ label, title, intro, children }: StepCardProps) {
  return (
    <section className="min-w-0 rounded-xl border border-line bg-white p-5 sm:p-8">
      <p className="font-mono text-label uppercase tracking-[0.08em] text-muted">{label}</p>
      <h1 className="mb-1.5 mt-2 text-[30px] font-medium leading-[1.1] tracking-[-0.04em] text-ink sm:text-[40px]">
        {title}
      </h1>
      <p className="mb-6 text-[15px]">{intro}</p>
      {children}
    </section>
  );
}

// Back on the left, the other buttons on the right, under a thin line
export function StepActions({ left, children }: { left?: ReactNode; children: ReactNode }) {
  return (
    <div className="mt-7 flex flex-wrap items-center justify-between gap-3 border-t border-line-soft pt-5">
      <div>{left}</div>
      <div className="flex flex-wrap gap-2.5">{children}</div>
    </div>
  );
}
