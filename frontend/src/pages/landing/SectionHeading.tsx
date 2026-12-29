import type { ReactNode } from 'react';

type SectionHeadingProps = { label: string; title: ReactNode; intro?: string };

// The green mono label, the big title and an optional paragraph, centred. Used by every landing section.
export function SectionHeading({ label, title, intro }: SectionHeadingProps) {
  return (
    <div className="mb-11 text-center">
      <p className="font-mono text-label uppercase text-green-ink">{label}</p>
      <h2 className="mt-3 text-[36px] font-normal leading-[1.08] tracking-[-0.04em] text-ink md:text-[52px]">
        {title}
      </h2>
      {intro && <p className="mx-auto mt-3.5 max-w-[640px] text-lg leading-[1.6]">{intro}</p>}
    </div>
  );
}
