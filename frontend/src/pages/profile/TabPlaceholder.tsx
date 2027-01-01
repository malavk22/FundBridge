import { Skeleton } from '../../components/ui/Skeleton';

// What the form area shows while the data comes in: the real layout with grey blocks
export function TabPlaceholder() {
  return (
    <div role="status" aria-label="Loading" className="rounded-xl border border-line bg-white p-6">
      <Skeleton className="h-3 w-24 rounded" />
      <Skeleton className="mt-4 h-7 w-48 rounded" />
      <Skeleton className="mt-8 h-10 w-full rounded-lg" />
      <Skeleton className="mt-5 h-10 w-full rounded-lg" />
      <Skeleton className="mt-5 h-24 w-full rounded-lg" />
    </div>
  );
}
