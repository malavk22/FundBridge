import type { ReactNode } from 'react';

// A white card with a small green mono title, like the cards on screen 20. "wide" takes both columns.
export function Section({
  title,
  children,
  wide,
}: {
  title: string;
  children: ReactNode;
  wide?: boolean;
}) {
  return (
    <section
      className={`rounded-xl border border-line bg-white p-[22px] ${wide ? 'md:col-span-2' : ''}`}
    >
      <h2 className="mb-4 font-mono text-label uppercase text-green-ink">{title}</h2>
      {children}
    </section>
  );
}
