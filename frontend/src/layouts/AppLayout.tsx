import { Outlet } from 'react-router-dom';
import { AppHeader, type NavItem } from '../components/ui/AppHeader';
import { LiveStrip } from '../components/ui/LiveStrip';

type AppLayoutProps = {
  nav: NavItem[];
  initials: string;
  userLabel: string;
  // Left out until there are real numbers to show: without items the strip is hidden
  stripItems?: { label: string; value: string }[];
  hasUnread?: boolean;
};

// Header, live strip and a grey page area, for everything after login.
// The caller passes the nav and user, because they depend on the logged-in role.
export function AppLayout({
  nav,
  initials,
  userLabel,
  stripItems = [],
  hasUnread,
}: AppLayoutProps) {
  return (
    <div className="min-h-screen overflow-x-clip bg-canvas">
      <AppHeader nav={nav} initials={initials} userLabel={userLabel} hasUnread={hasUnread} />
      <LiveStrip items={stripItems} />
      <main className="mx-auto max-w-app px-8 pb-12 pt-7">
        <Outlet />
      </main>
    </div>
  );
}
