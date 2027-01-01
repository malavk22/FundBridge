import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { Navigate, NavLink, useBlocker, useParams } from 'react-router-dom';
import { useLocations, useSectors, useStages } from '../../api/lookups';
import { useStartup } from '../../api/startups';
import { useAuth } from '../../auth/AuthContext';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { EmptyState } from '../../components/ui/EmptyState';
import { ErrorState } from '../../components/ui/ErrorState';
import { BasicsTab } from './BasicsTab';
import { ListsTab } from './ListsTab';
import { MarketTab } from './MarketTab';
import { PrivacyTab } from './PrivacyTab';
import { ProductTab } from './ProductTab';
import { sectionPath, sections, type SectionId } from './sections';
import { CompletenessCard, MrrPreview } from './SidePanels';
import { TeamTab } from './TeamTab';
import type { TabProps } from './tabProps';
import type { Row } from './tractionRows';
import { TractionTab } from './TractionTab';

// /app/profile/edit/:tab, for the team of a startup (screen 15)
export default function StartupEditPage() {
  const { user } = useAuth();
  const { tab } = useParams();
  const orgId = user?.org?.id ?? '';
  const startup = useStartup(orgId);
  const lookups = [useLocations(), useSectors(), useStages()];
  const [tractionRows, setTractionRows] = useState<Row[]>([]);
  // true while the open tab holds changes that are not saved
  const [dirty, setDirty] = useState(false);
  const onDirty = useCallback((value: boolean) => setDirty(value), []);

  // Moving to another address with unsaved changes asks first (the back button too)
  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) =>
      dirty && currentLocation.pathname !== nextLocation.pathname,
  );
  // Closing or reloading the browser tab is asked by the browser itself
  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  // Investors have their own edit page. Somebody without an organisation is sent to onboarding first.
  if (!user?.org || user.org.kind !== 'STARTUP') return <Navigate to="/app" replace />;
  const current = sections.find((section) => section.id === tab);
  if (!current) return <Navigate to={sectionPath('basics')} replace />;

  if (startup.isError || lookups.some((query) => query.isError)) {
    return (
      <ErrorState title="Could not load your profile">
        Check your connection and reload the page.
      </ErrorState>
    );
  }
  if (!startup.data || lookups.some((query) => !query.data)) {
    return (
      <p role="status" className="text-sm text-muted">
        Loading...
      </p>
    );
  }

  const profile = startup.data.profile;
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
      <h1 className="mb-6 mt-1 text-title text-ink">Your startup profile</h1>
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
        {profile || current.id === 'basics' ? (
          // key: a different tab starts with its own fresh form
          <div key={current.id}>{tabs[current.id]()}</div>
        ) : (
          <EmptyState title="Start with the basics">
            Save the Basics tab first. The other tabs open after that.
          </EmptyState>
        )}
        <div className="flex flex-col gap-5">
          {current.id === 'traction' && <MrrPreview rows={tractionRows} />}
          <CompletenessCard value={profile?.completenessPct ?? 0} sections={profile?.sections} />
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
