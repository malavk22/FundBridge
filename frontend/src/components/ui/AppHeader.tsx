import { Bell, Menu, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { Avatar } from './Avatar';
import { Logo } from './Logo';

export type NavItem = { to: string; label: string };

type AppHeaderProps = {
  nav: NavItem[];
  initials: string;
  // "Krishi Grid Labs · Founder"
  userLabel: string;
  // Where the name and avatar lead to, like the settings page
  userLink?: string;
  // Left out until notifications exist: without this prop there is no bell button
  hasUnread?: boolean;
};

export function AppHeader({ nav, initials, userLabel, userLink, hasUnread }: AppHeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    function closeOnEscape(event: KeyboardEvent) {
      if (event.key !== 'Escape') return;
      setMenuOpen(false);
      menuButton.current?.focus();
    }
    document.addEventListener('keydown', closeOnEscape);
    return () => document.removeEventListener('keydown', closeOnEscape);
  }, [menuOpen]);

  function linkClass({ isActive }: { isActive: boolean }) {
    return `rounded-[6px] px-3 py-[7px] ${isActive ? 'bg-line-soft font-semibold text-ink' : 'hover:bg-line-soft'}`;
  }

  const nameAndAvatar = (
    <span className="flex items-center gap-3.5">
      <Avatar initials={initials} size={32} />
      <span className="text-sm">{userLabel}</span>
    </span>
  );
  const userPart = userLink ? (
    <Link
      to={userLink}
      title="Settings"
      onClick={() => setMenuOpen(false)}
      className="block rounded-md hover:text-ink"
    >
      {nameAndAvatar}
    </Link>
  ) : (
    nameAndAvatar
  );

  return (
    <header className="border-b border-line bg-white">
      <div className="mx-auto flex max-w-app items-center justify-between gap-4 px-8 py-[13px]">
        <Logo to="/app" />
        <nav aria-label="Main" className="hidden gap-1 text-sm lg:flex">
          {/* end: only the Dashboard (/app) must match exactly, or it is active on every page below it */}
          {nav.map((item) => (
            <NavLink key={item.to} to={item.to} end={item.to === '/app'} className={linkClass}>
              {item.label}
            </NavLink>
          ))}
        </nav>
        <div className="flex items-center gap-3.5">
          {hasUnread !== undefined && (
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
          )}
          <div className="hidden lg:block">{userPart}</div>
          <button
            ref={menuButton}
            type="button"
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={menuOpen}
            aria-controls="app-menu"
            onClick={() => setMenuOpen(!menuOpen)}
            className="inline-flex h-[34px] w-[34px] items-center justify-center rounded-md border border-field text-ink lg:hidden"
          >
            {menuOpen ? <X size={18} aria-hidden="true" /> : <Menu size={18} aria-hidden="true" />}
          </button>
        </div>
      </div>
      {menuOpen && (
        <div id="app-menu" className="border-t border-line-soft px-8 pb-5 pt-2 lg:hidden">
          <nav aria-label="Main" className="flex flex-col gap-1 text-sm">
            {nav.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/app'}
                onClick={() => setMenuOpen(false)}
                className={linkClass}
              >
                {item.label}
              </NavLink>
            ))}
          </nav>
          <div className="mt-4">{userPart}</div>
        </div>
      )}
    </header>
  );
}
