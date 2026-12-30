import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from './AuthContext';

// Wrap the log in and sign up pages. Someone already logged in goes to the app instead.
export function RedirectIfLoggedIn() {
  const { user, loading } = useAuth();
  // from: set by RequireAuth. Right after logging in, this redirect must lead there too.
  const state = useLocation().state as { from?: string } | null;

  if (loading) {
    return (
      <p role="status" className="text-sm text-muted">
        Loading...
      </p>
    );
  }
  if (user) return <Navigate to={state?.from ?? '/app'} replace />;
  return <Outlet />;
}
