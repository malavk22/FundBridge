import type { CSSProperties } from 'react';

type SkeletonProps = { className?: string; style?: CSSProperties };

// A grey placeholder shape shown while data loads.
export function Skeleton({ className = '', style }: SkeletonProps) {
  return (
    <div aria-hidden="true" className={`animate-pulse bg-line-soft ${className}`} style={style} />
  );
}

// One list row: a square, two lines of text and a small tag.
export function SkeletonRow({ widths = ['70%', '45%'] }: { widths?: [string, string] }) {
  return (
    <div role="status" aria-label="Loading" className="flex items-center gap-3 py-2.5">
      <Skeleton className="h-[38px] w-[38px] rounded-[9px]" />
      <div className="flex-1">
        <Skeleton className="h-2.5 rounded" style={{ width: widths[0] }} />
        <Skeleton className="mt-2 h-2 rounded" style={{ width: widths[1] }} />
      </div>
      <Skeleton className="h-[22px] w-10 rounded" />
    </div>
  );
}
