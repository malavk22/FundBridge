import { useState } from 'react';
import { Navigate, NavLink, useParams } from 'react-router-dom';
import { useLocations, useSectors, useStages } from '../../api/lookups';
import { useStartup } from '../../api/startups';
import { useAuth } from '../../auth/AuthContext';
import { EmptyState } from '../../components/ui/EmptyState';
import { ErrorState } from '../../components/ui/ErrorState';
import { BasicsTab } from './BasicsTab';
import { MarketTab } from './MarketTab';
import { ProductTab } from './ProductTab';
import { sectionPath, sections, type SectionId } from './sections';
import { CompletenessCard, MrrPreview } from './SidePanels';
import { TeamTab } from './TeamTab';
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
  const props = {
    orgId,
    orgName: user.org.name,
    profile,
    canEdit: user.permission === 'OWNER' || user.permission === 'EDITOR',
    isOwner: user.permission === 'OWNER',
  };
  const tabs: Record<SectionId, () => React.ReactNode> = {
    basics: () => <BasicsTab {...props} />,
    team: () => <TeamTab {...props} />,
    product: () => <ProductTab {...props} />,
    market: () => <MarketTab {...props} />,
    traction: () => <TractionTab {...props} onRows={setTractionRows} />,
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
                    `block whitespace-nowrap rounded-md px-3 py-2.5 text-sm ${isActive ? 'bg-line-soft font-medium text-ink' : 'text-body hover:text-ink'}`
                  }
                >
                  {section.label}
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
          <CompletenessCard value={profile?.completenessPct ?? 0} />
        </div>
      </div>
    </>
  );
}
