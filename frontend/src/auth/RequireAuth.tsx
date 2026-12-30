import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from './AuthContext';

// Wrap the routes that need a login. A logged-out visitor goes to /login and comes back after.
export function RequireAuth() {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <p role="status" className="p-8 text-sm text-muted">
        Loading...
      </p>
    );
  }
  // Keep the query string and the hash too, so a link like /app?tab=team#invites survives the login
  const from = location.pathname + location.search + location.hash;
  if (!user) return <Navigate to="/login" replace state={{ from }} />;
  return <Outlet />;
}
