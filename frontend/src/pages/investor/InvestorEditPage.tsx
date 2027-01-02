import { useQueryClient } from '@tanstack/react-query';
import { useEffect, type ReactNode } from 'react';
import { Link, Navigate, NavLink, useParams } from 'react-router-dom';
import { useInvestor } from '../../api/investors';
import { useLocations, useSectors, useStages } from '../../api/lookups';
import { prefetchProfileList, type ListPath } from '../../api/startups';
import { useAuth } from '../../auth/AuthContext';
import { buttonClass } from '../../components/ui/Button';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { EmptyState } from '../../components/ui/EmptyState';
import { ErrorState } from '../../components/ui/ErrorState';
import { Skeleton } from '../../components/ui/Skeleton';
import { CompletenessCard } from '../profile/SidePanels';
import { TabPlaceholder } from '../profile/TabPlaceholder';
import { useUnsavedWarning } from '../profile/useUnsavedWarning';
import { InvestorFieldsTab } from './InvestorFieldsTab';
import { InvestorListsTab } from './InvestorListsTab';
import {
  investorPath,
  investorSections,
  scoreNames,
  type InvestorSectionId,
} from './investorSections';
import type { InvestorTabProps } from './investorTabProps';
import { ThesisTab } from './ThesisTab';

// The lists each tab reads, so they can be asked for while the profile is still loading
const tabLists: Partial<Record<InvestorSectionId, ListPath[]>> = {
  portfolio: ['portfolio'],
  exits: ['exits', 'portfolio'],
};
// The tabs that use the sector, stage and city lists
const needsLookups: InvestorSectionId[] = ['thesis', 'portfolio'];

// /app/profile/edit/:tab, for the team of an investor (screen 15, with the investor tabs)
export default function InvestorEditPage() {
  const { user } = useAuth();
  const { tab } = useParams();
  const orgId = user?.org?.id ?? '';
  const queryClient = useQueryClient();
  const investor = useInvestor(orgId);
  const lookups = [useLocations(), useSectors(), useStages()];
  const { onDirty, blocker } = useUnsavedWarning();

  // Ask for the tab's lists now, at the same time as the profile, not after it
  useEffect(() => {
    const paths = tabLists[tab as InvestorSectionId] ?? [];
    if (orgId) paths.forEach((path) => prefetchProfileList(queryClient, orgId, path, 'investors'));
  }, [orgId, tab, queryClient]);

  if (!user?.org || user.org.kind !== 'INVESTOR') return <Navigate to="/app" replace />;
  const current = investorSections.find((section) => section.id === tab);
  if (!current) return <Navigate to={investorPath('basics')} replace />;

  const wantsLookups = needsLookups.includes(current.id);
  if (investor.isError || (wantsLookups && lookups.some((query) => query.isError))) {
    return (
      <ErrorState title="Could not load your profile">
        Check your connection and reload the page.
      </ErrorState>
    );
  }
  // Until the data is here, the page shows its layout with grey blocks
  const loaded = Boolean(investor.data) && (!wantsLookups || lookups.every((query) => query.data));
  const profile = investor.data?.profile ?? null;
  const props: InvestorTabProps = {
    orgId,
    profile,
    canEdit: user.permission === 'OWNER' || user.permission === 'EDITOR',
    onDirty,
  };
  const tabs: Record<InvestorSectionId, () => ReactNode> = {
    basics: () => <InvestorFieldsTab id="basics" {...props} />,
    thesis: () => <ThesisTab {...props} />,
    ticket: () => <InvestorFieldsTab id="ticket" {...props} />,
    portfolio: () => <InvestorListsTab id="portfolio" {...props} />,
    exits: () => <InvestorListsTab id="exits" {...props} />,
    process: () => <InvestorFieldsTab id="process" {...props} />,
  };

  return (
    <>
      <p className="font-mono text-label uppercase tracking-[0.08em] text-muted">
        Edit profile · {user.org.name}
      </p>
      <div className="mb-6 mt-1 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-title text-ink">Your investor profile</h1>
        <Link to={`/app/investors/${orgId}`} className={buttonClass('ghost')}>
          View profile
        </Link>
      </div>
      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-5 lg:grid-cols-[200px_minmax(0,1fr)_300px]">
        <nav aria-label="Profile sections" className="rounded-xl border border-line bg-white p-2">
          <ul className="flex gap-1 overflow-x-auto lg:flex-col">
            {investorSections.map((section) => (
              <li key={section.id}>
                <NavLink
                  to={investorPath(section.id)}
                  className={({ isActive }) =>
                    `flex items-center justify-between gap-3 whitespace-nowrap rounded-md px-3 py-2.5 text-sm ${isActive ? 'bg-line-soft font-medium text-ink' : 'text-body hover:text-ink'}`
                  }
                >
                  {section.short}
                  <Mark share={section.score ? profile?.sections?.[section.score] : undefined} />
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
        {!loaded ? (
          <TabPlaceholder />
        ) : profile || current.id === 'basics' ? (
          // key: a different tab starts with its own fresh form
          <div key={current.id}>{tabs[current.id]()}</div>
        ) : (
          <EmptyState title="Start with the basics">
            Save the Basics tab first. The other tabs open after that.
          </EmptyState>
        )}
        <div className="flex flex-col gap-5">
          {loaded ? (
            <CompletenessCard
              value={profile?.completenessPct ?? 0}
              sections={profile?.sections}
              names={scoreNames}
            />
          ) : (
            <Skeleton className="h-36 w-full rounded-xl" />
          )}
        </div>
      </div>
      <ConfirmDialog
        open={blocker.state === 'blocked'}
        title="Leave without saving?"
        confirmLabel="Leave"
        onConfirm={() => blocker.proceed?.()}
        onCancel={() => blocker.reset?.()}
      >
        You have changes that are not saved. If you leave now, they are lost.
      </ConfirmDialog>
    </>
  );
}

// A green tick for a finished section, an empty circle for one that is not, nothing for unscored tabs
function Mark({ share }: { share: number | undefined }) {
  if (share === undefined) return null;
  return share >= 1 ? (
    <span className="text-green-ink" aria-label="Complete">
      ✓
    </span>
  ) : (
    <span className="text-muted" aria-label="Not complete yet">
      ○
    </span>
  );
}
