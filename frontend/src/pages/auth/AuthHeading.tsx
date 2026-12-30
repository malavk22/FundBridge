import type { ReactNode } from 'react';

// Small label, big title and one line under it. Same look as the sign-up page.
type AuthHeadingProps = { label: string; title: string; children?: ReactNode };

export function AuthHeading({ label, title, children }: AuthHeadingProps) {
  return (
    <>
      <p className="font-mono text-label uppercase tracking-[0.08em] text-muted">{label}</p>
      <h1 className="mb-1.5 mt-2.5 text-[44px] font-medium leading-[1.1] tracking-[-0.045em] text-ink">
        {title}
      </h1>
      {children && <p className="mb-[26px] text-[15px]">{children}</p>}
    </>
  );
}
