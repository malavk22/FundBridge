import type { UseQueryResult } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { ErrorState } from '../../components/ui/ErrorState';
import { Skeleton } from '../../components/ui/Skeleton';

// A white card with a title row, used by every section of a profile page
export function ViewCard({
  title,
  note,
  children,
}: {
  title: string;
  note?: string;
  children: ReactNode;
}) {
  return (
    <section className="min-w-0 overflow-hidden rounded-xl border border-line bg-white">
      <div className="flex items-center justify-between gap-3 border-b border-line-soft px-5 py-3.5">
        <h2 className="text-[17px] font-semibold text-ink">{title}</h2>
        {note && <span className="font-mono text-label uppercase text-muted">{note}</span>}
      </div>
      {children}
    </section>
  );
}

// The body of a card that shows a list: loading, error and empty are the same everywhere
export function ListBody<T>({
  query,
  empty,
  children,
}: {
  query: UseQueryResult<T[]>;
  empty: string;
  children: (rows: T[]) => ReactNode;
}) {
  if (query.isError) {
    return (
      <div className="p-5">
        <ErrorState title="Could not load this">Reload the page to try again.</ErrorState>
      </div>
    );
  }
  if (!query.data) {
    return (
      <div role="status" aria-label="Loading" className="p-5">
        <Skeleton className="h-5 w-1/2 rounded" />
        <Skeleton className="mt-3 h-5 w-3/4 rounded" />
      </div>
    );
  }
  if (query.data.length === 0) return <p className="p-5 text-sm">{empty}</p>;
  return children(query.data);
}

// Label and text pairs in two columns. Empty ones are left out.
export function Facts({ items }: { items: [string, ReactNode][] }) {
  const filled = items.filter(([, value]) => value !== null && value !== undefined && value !== '');
  if (filled.length === 0) return null;
  return (
    <dl className="grid gap-x-8 gap-y-5 sm:grid-cols-2">
      {filled.map(([label, value]) => (
        <div key={label} className="min-w-0">
          <dt className="font-mono text-label uppercase text-muted">{label}</dt>
          <dd className="mt-1.5 whitespace-pre-line break-words text-[15px] leading-[1.55] text-ink">
            {value}
          </dd>
        </div>
      ))}
    </dl>
  );
}

// A link that another user typed. Only http and https are made clickable, never "javascript:".
export function UserLink({ url }: { url: string | null }) {
  if (!url) return null;
  if (!/^https?:\/\//i.test(url)) return <>{url}</>;
  return (
    <a href={url} target="_blank" rel="noopener noreferrer" className="break-all underline">
      {url.replace(/^https?:\/\/(www\.)?/i, '').replace(/\/$/, '')}
    </a>
  );
}
