import { Bell } from 'lucide-react';
import { NavLink } from 'react-router-dom';
import { Avatar } from './Avatar';
import { Logo } from './Logo';

export type NavItem = { to: string; label: string };

type AppHeaderProps = {
  nav: NavItem[];
  initials: string;
  // "Krishi Grid Labs · Founder"
  userLabel: string;
  hasUnread?: boolean;
};

export function AppHeader({ nav, initials, userLabel, hasUnread = false }: AppHeaderProps) {
  return (
    <header className="border-b border-line bg-white">
      <div className="mx-auto flex max-w-app items-center justify-between gap-4 px-8 py-[13px]">
        <Logo />
        <nav aria-label="Main" className="flex gap-1 text-sm">
          {nav.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `rounded-[6px] px-3 py-[7px] ${isActive ? 'bg-line-soft font-semibold text-ink' : 'hover:bg-line-soft'}`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>
        <div className="flex items-center gap-3.5">
          <button
            type="button"
            aria-label={hasUnread ? 'Notifications, you have unread ones' : 'Notifications'}
            className="relative inline-flex h-[34px] w-[34px] items-center justify-center rounded-md border border-field text-ink"
          >
            <Bell size={16} strokeWidth={1.75} aria-hidden="true" />
            {hasUnread && (
              <span className="absolute right-[7px] top-1.5 h-[7px] w-[7px] rounded-full bg-green" />
            )}
          </button>
          <Avatar initials={initials} size={32} />
          <span className="text-sm">{userLabel}</span>
        </div>
      </div>
    </header>
  );
}
