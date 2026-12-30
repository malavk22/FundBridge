import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../auth/AuthContext';
import { Button } from '../../components/ui/Button';

// Placeholder for the logged-in area. The real dashboards come in the next milestones.
export default function AppHomePage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [loggingOut, setLoggingOut] = useState(false);

  async function onLogout() {
    setLoggingOut(true);
    await logout();
    navigate('/login', { replace: true });
  }

  return (
    <main className="mx-auto max-w-xl p-8">
      <h1 className="text-title text-ink">Hello, {user?.fullName}</h1>
      <p className="mt-2">
        You are logged in as {user?.email} ({user?.role}).
        {user?.org ? ` Organisation: ${user.org.name}.` : ' You have no organisation yet.'}
      </p>
      <p className="mt-2">The dashboard is not built yet.</p>
      <Button type="button" onClick={onLogout} disabled={loggingOut} className="mt-6">
        {loggingOut ? 'Logging out...' : 'Log out'}
      </Button>
    </main>
  );
}
