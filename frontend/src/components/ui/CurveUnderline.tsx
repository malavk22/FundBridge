import type { ReactNode } from 'react';

// A hand-drawn green line under one to three important words. Marketing pages, and one page title in the app.
export function CurveUnderline({ children }: { children: ReactNode }) {
  return (
    <span className="relative inline-block whitespace-nowrap">
      {children}
      <svg
        viewBox="0 0 400 24"
        preserveAspectRatio="none"
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-3 left-[2%] h-[18px] w-[96%] overflow-visible"
      >
        <path
          d="M4 15 C 90 6, 230 3, 396 9"
          fill="none"
          className="stroke-green"
          strokeWidth="4"
          strokeLinecap="round"
        />
        <path
          d="M40 20 C 140 13, 260 12, 360 16"
          fill="none"
          className="stroke-green"
          strokeWidth="2.2"
          strokeLinecap="round"
          opacity="0.55"
        />
      </svg>
    </span>
  );
}
