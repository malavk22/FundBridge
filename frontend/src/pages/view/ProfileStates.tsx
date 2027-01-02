import { EmptyState } from '../../components/ui/EmptyState';
import { ErrorState } from '../../components/ui/ErrorState';
import { Skeleton } from '../../components/ui/Skeleton';
import { ApiError } from '../../lib/api';

// The profile does not exist, or it could not be loaded
export function ProfileProblem({ error, what }: { error: unknown; what: string }) {
  if (error instanceof ApiError && (error.status === 404 || error.status === 400)) {
    return (
      <EmptyState title={`This ${what} was not found`}>
        The link may be wrong, or the profile was removed.
      </EmptyState>
    );
  }
  return (
    <ErrorState title="Could not load this profile">
      Check your connection and reload the page.
    </ErrorState>
  );
}

// The layout in grey blocks while the profile loads
export function ProfileSkeleton() {
  return (
    <div role="status" aria-label="Loading">
      <Skeleton className="h-16 w-72 max-w-full rounded-lg" />
      <div className="mt-10 grid gap-4 lg:grid-cols-[minmax(0,1fr)_360px]">
        <Skeleton className="h-64 w-full rounded-xl" />
        <Skeleton className="h-64 w-full rounded-xl" />
      </div>
    </div>
  );
}
