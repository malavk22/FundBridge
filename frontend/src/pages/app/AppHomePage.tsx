import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../auth/AuthContext';
import { Button } from '../../components/ui/Button';
import { FormError } from '../../components/ui/FormError';

// Placeholder for the logged-in area. The real dashboards come in the next milestones.
export default function AppHomePage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [loggingOut, setLoggingOut] = useState(false);
  const [logoutError, setLogoutError] = useState<string | null>(null);

  async function onLogout() {
    setLoggingOut(true);
    setLogoutError(null);
    try {
      await logout();
      navigate('/login', { replace: true });
    } catch {
      setLogoutError("Couldn't log out. Check your connection and try again.");
      setLoggingOut(false);
    }
  }

  return (
    <div className="max-w-xl">
      <h1 className="text-title text-ink">Hello, {user?.fullName}</h1>
      <p className="mt-2">
        You are logged in as {user?.email} ({user?.role}).
        {user?.org ? ` Organisation: ${user.org.name}.` : ' You have no organisation yet.'}
      </p>
      <p className="mt-2">The dashboard is not built yet.</p>
      {user?.org && (
        <p className="mt-2">
          <Link to="/app/profile/edit" className="underline">
            Edit your {user.org.kind === 'STARTUP' ? 'startup' : 'investor'} profile
          </Link>{' '}
          or{' '}
          <Link
            to={`/app/${user.org.kind === 'STARTUP' ? 'startups' : 'investors'}/${user.org.id}`}
            className="underline"
          >
            view it
          </Link>
        </p>
      )}
      {user?.org?.kind === 'STARTUP' && (
        <p className="mt-2">
          <Link to="/app/round" className="underline">
            Edit your funding round
          </Link>
        </p>
      )}
      <p className="mt-2">
        <Link to="/app/settings" className="underline">
          Settings
        </Link>
      </p>
      <div className="mt-4">
        <FormError message={logoutError ?? undefined} />
      </div>
      <Button type="button" onClick={onLogout} disabled={loggingOut} className="mt-6">
        {loggingOut ? 'Logging out...' : 'Log out'}
      </Button>
    </div>
  );
}
