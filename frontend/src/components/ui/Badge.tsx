import type { ReactNode } from 'react';

export type BadgeVariant = 'verified' | 'review' | 'private' | 'neutral' | 'danger' | 'dark';

const variants: Record<BadgeVariant, string> = {
  verified: 'bg-green-tint text-green-ink',
  review: 'bg-amber-tint text-amber-ink',
  private: 'bg-amber-tint text-amber-ink',
  neutral: 'bg-line-soft text-body',
  danger: 'bg-danger-tint text-danger',
  dark: 'bg-ink text-white',
};

// The text always says the status in words, never colour alone. Write the tick yourself: "✓ VERIFIED".
export function Badge({
  variant = 'neutral',
  children,
}: {
  variant?: BadgeVariant;
  children: ReactNode;
}) {
  return (
    <span
      className={`inline-block whitespace-nowrap rounded-sm px-[7px] py-[3px] font-mono text-[10px] uppercase ${variants[variant]}`}
    >
      {children}
    </span>
  );
}
