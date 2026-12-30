import { useAuth, type CurrentUser } from '../auth/AuthContext';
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

// "Krishi Grid Labs" gives "KG"
function initialsOf(name: string) {
  const words = name.trim().split(/\s+/);
  return words
    .slice(0, 2)
    .map((word) => word.charAt(0).toUpperCase())
    .join('');
}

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
      // The live numbers come from the API in a later milestone
      stripItems={[]}
    />
  );
}
