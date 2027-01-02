import type { ReactNode } from 'react';
import { Avatar } from '../../components/ui/Avatar';
import { Tabs, type TabItem } from '../../components/ui/Tabs';
import { initialsOf } from '../../lib/initials';

type Props = {
  label: string;
  name: string;
  // Parts of the grey line, empty ones are left out
  facts: (string | null | undefined)[];
  badges?: ReactNode;
  action?: ReactNode;
  tabs: TabItem[];
  tab: string;
  onTab: (id: string) => void;
};

// The white band on top of a profile (screens 07 and 08). The ::before layer paints it over the full window width.
export function ProfileHeader({ label, name, facts, badges, action, tabs, tab, onTab }: Props) {
  return (
    <header className="relative isolate -mt-7 mb-6 pt-7 before:absolute before:inset-y-0 before:left-1/2 before:-z-10 before:w-screen before:-translate-x-1/2 before:border-b before:border-line before:bg-white">
      <div className="flex flex-wrap items-start justify-between gap-5">
        <div className="flex min-w-0 flex-col gap-4 sm:flex-row sm:gap-6">
          <Avatar initials={initialsOf(name)} size={70} />
          <div className="min-w-0">
            <p className="font-mono text-label uppercase text-muted">{label}</p>
            <h1 className="mt-1 break-words text-[32px] font-medium leading-[1.05] tracking-[-0.045em] text-ink sm:text-title">
              {name}
            </h1>
            <p className="mt-2 text-[15px]">{facts.filter(Boolean).join(' · ')}</p>
            {badges && <div className="mt-3 flex flex-wrap gap-1.5">{badges}</div>}
          </div>
        </div>
        {action}
      </div>
      <div className="mt-6 overflow-x-auto whitespace-nowrap [scrollbar-width:none] [&>div]:border-b-0">
        <Tabs items={tabs} value={tab} onChange={onTab} />
      </div>
    </header>
  );
}
