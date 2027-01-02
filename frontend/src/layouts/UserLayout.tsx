import { useAuth, type CurrentUser } from '../auth/AuthContext';
import { initialsOf } from '../lib/initials';
import { AppLayout } from './AppLayout';
import { founderNav, investorNav, staffNav } from './navigation';

const roles: Record<string, { label: string; nav: typeof founderNav }> = {
  FOUNDER_OWNER: { label: 'Founder', nav: founderNav },
  FOUNDER_MEMBER: { label: 'Founder', nav: founderNav },
  INVESTOR_OWNER: { label: 'Investor', nav: investorNav },
  INVESTOR_ANALYST: { label: 'Investor', nav: investorNav },
  VERIFIER: { label: 'Verifier', nav: staffNav },
  ADMIN: { label: 'Admin', nav: staffNav },
};

// The app layout filled in for the logged-in user. Only use it where there is one.
export function UserLayout() {
  const { user } = useAuth();
  const { fullName, org, role } = user as CurrentUser;
  const name = org?.name ?? fullName;
  const { label, nav } = roles[role];

  return (
    <AppLayout
      nav={nav}
      initials={initialsOf(name)}
      userLabel={`${name} · ${label}`}
      userLink="/app/settings"
    />
  );
}
