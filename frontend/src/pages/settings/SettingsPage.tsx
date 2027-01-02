import { Navigate, NavLink, useParams } from 'react-router-dom';
import { useAuth } from '../../auth/AuthContext';
import { AccountTab } from './AccountTab';
import { PasswordCard } from './PasswordCard';
import { SessionsCard } from './SessionsCard';
import { TeamTab } from './TeamTab';
import { TwoFactorCard } from './TwoFactorCard';

const tabs = [
  { id: 'account', label: 'Account' },
  { id: 'security', label: 'Security' },
  { id: 'team', label: 'Team and invites' },
];

// /app/settings/:tab (screen 17). Notifications and Privacy come with their own milestones.
export default function SettingsPage() {
  const { user } = useAuth();
  const { tab } = useParams();
  // Verifiers and admins have no organisation, so no team
  const shown = tabs.filter(({ id }) => id !== 'team' || user?.org);
  const current = shown.find(({ id }) => id === tab);
  if (!user || !current) return <Navigate to="/app/settings/account" replace />;

  return (
    <>
      <p className="font-mono text-label uppercase tracking-[0.08em] text-muted">Settings</p>
      <h1 className="mb-5 mt-1 text-title text-ink">{current.label}</h1>
      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-4 lg:grid-cols-[240px_minmax(0,1fr)]">
        <nav aria-label="Settings" className="rounded-xl border border-line bg-white p-2">
          <ul className="flex gap-1 overflow-x-auto lg:flex-col">
            {shown.map(({ id, label }) => (
              <li key={id}>
                <NavLink
                  to={`/app/settings/${id}`}
                  className={({ isActive }) =>
                    `block whitespace-nowrap rounded-md px-3 py-2.5 text-sm ${isActive ? 'bg-line-soft font-semibold text-ink' : 'hover:text-ink'}`
                  }
                >
                  {label}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
        <div className="flex min-w-0 flex-col gap-4">
          {current.id === 'account' && <AccountTab user={user} />}
          {current.id === 'security' && (
            <>
              <PasswordCard />
              <TwoFactorCard />
              <SessionsCard />
            </>
          )}
          {current.id === 'team' && user.org && (
            <TeamTab orgId={user.org.id} userId={user.id} isOwner={user.permission === 'OWNER'} />
          )}
        </div>
      </div>
    </>
  );
}
