import { useAuth } from '../auth/AuthContext';
import { PublicLayout } from './PublicLayout';
import { UserLayout } from './UserLayout';

// An unknown address keeps the header the visitor already had: app or public.
export function NotFoundLayout() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <p role="status" className="p-8 text-sm text-muted">
        Loading...
      </p>
    );
  }
  return user ? <UserLayout /> : <PublicLayout />;
}
