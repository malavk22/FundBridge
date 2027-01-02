import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useState, type ReactNode } from 'react';
import { Link, Navigate, NavLink, useParams } from 'react-router-dom';
import { useLocations, useSectors, useStages } from '../../api/lookups';
import { prefetchProfileList, useStartup, type ListPath } from '../../api/startups';
import { useAuth } from '../../auth/AuthContext';
import { buttonClass } from '../../components/ui/Button';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { EmptyState } from '../../components/ui/EmptyState';
import { ErrorState } from '../../components/ui/ErrorState';
import { Skeleton } from '../../components/ui/Skeleton';
import { BasicsTab } from './BasicsTab';
import { ListsTab } from './ListsTab';
import { MarketTab } from './MarketTab';
import { PrivacyTab } from './PrivacyTab';
import { ProductTab } from './ProductTab';
import { sectionPath, sections, type SectionId } from './sections';
import { CompletenessCard, MrrPreview } from './SidePanels';
import { TabPlaceholder } from './TabPlaceholder';
import { TeamTab } from './TeamTab';
import type { TabProps } from './tabProps';
import type { Row } from './tractionRows';
import { TractionTab } from './TractionTab';
import { useUnsavedWarning } from './useUnsavedWarning';

// The lists each tab reads, so they can be asked for while the profile is still loading
const tabLists: Partial<Record<SectionId, ListPath[]>> = {
  team: ['founders'],
  traction: ['metrics'],
  financials: ['financials', 'prior-funding'],
  achievements: ['achievements', 'ip'],
  risks: ['risks'],
};

// /app/profile/edit/:tab, for the team of a startup (screen 15)
export default function StartupEditPage() {
  const { user } = useAuth();
  const { tab } = useParams();
  const orgId = user?.org?.id ?? '';
  const queryClient = useQueryClient();
  const startup = useStartup(orgId);
  // Only the Basics tab needs the lookup lists
  const lookups = [useLocations(), useSectors(), useStages()];
  const needsLookups = tab === 'basics';
  const [tractionRows, setTractionRows] = useState<Row[]>([]);
  // Unsaved changes: a tab reports them, and leaving the page asks first
  const { onDirty, blocker } = useUnsavedWarning();
  // Ask for the tab's lists now, at the same time as the profile, not after it
  useEffect(() => {
    const paths = tabLists[tab as SectionId] ?? [];
    if (orgId) paths.forEach((path) => prefetchProfileList(queryClient, orgId, path));
  }, [orgId, tab, queryClient]);
  // Investors have their own edit page. Somebody without an organisation is sent to onboarding first.
  if (!user?.org || user.org.kind !== 'STARTUP') return <Navigate to="/app" replace />;
  const current = sections.find((section) => section.id === tab);
  if (!current) return <Navigate to={sectionPath('basics')} replace />;

  if (startup.isError || (needsLookups && lookups.some((query) => query.isError))) {
    return (
      <ErrorState title="Could not load your profile">
        Check your connection and reload the page.
      </ErrorState>
    );
  }
  // Until the data is here, the page shows its layout with grey blocks
  const loaded = Boolean(startup.data) && (!needsLookups || lookups.every((query) => query.data));
  const profile = startup.data?.profile ?? null;
  const props: TabProps = {
    orgId,
    orgName: user.org.name,
    profile,
    canEdit: user.permission === 'OWNER' || user.permission === 'EDITOR',
    isOwner: user.permission === 'OWNER',
    onDirty,
  };
  const tabs: Record<SectionId, () => ReactNode> = {
    basics: () => <BasicsTab {...props} />,
    team: () => <TeamTab {...props} />,
    product: () => <ProductTab {...props} />,
    market: () => <MarketTab {...props} />,
    traction: () => <TractionTab {...props} onRows={setTractionRows} />,
    financials: () => <ListsTab id="financials" {...props} />,
    achievements: () => <ListsTab id="achievements" {...props} />,
    risks: () => <ListsTab id="risks" {...props} />,
    privacy: () => <PrivacyTab {...props} />,
  };

  return (
    <>
      <p className="font-mono text-label uppercase tracking-[0.08em] text-muted">
        Edit profile · {user.org.name}
      </p>
      <div className="mb-6 mt-1 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-title text-ink">Your startup profile</h1>
        <Link to={`/app/startups/${orgId}`} className={buttonClass('ghost')}>
          View profile
        </Link>
      </div>
      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-5 lg:grid-cols-[200px_minmax(0,1fr)_300px]">
        <nav aria-label="Profile sections" className="rounded-xl border border-line bg-white p-2">
          <ul className="flex gap-1 overflow-x-auto lg:flex-col">
            {sections.map((section) => (
              <li key={section.id}>
                <NavLink
                  to={sectionPath(section.id)}
                  className={({ isActive }) =>
                    `flex items-center justify-between gap-3 whitespace-nowrap rounded-md px-3 py-2.5 text-sm ${isActive ? 'bg-line-soft font-medium text-ink' : 'text-body hover:text-ink'}`
                  }
                >
                  {section.label}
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
          {current.id === 'traction' && <MrrPreview rows={tractionRows} />}
          {loaded ? (
            <CompletenessCard value={profile?.completenessPct ?? 0} sections={profile?.sections} />
          ) : (
            <Skeleton className="h-36 w-full rounded-xl" />
          )}
          <Link to="/app/round" className="text-sm text-ink underline">
            Edit your funding round
          </Link>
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
