import type { ReactNode } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { useLocations, useSectors, useStages } from '../../api/lookups';
import { useRounds } from '../../api/rounds';
import { useStartup } from '../../api/startups';
import { useAuth } from '../../auth/AuthContext';
import { buttonClass } from '../../components/ui/Button';
import { cityName } from '../../components/ui/CityPicker';
import { EmptyState } from '../../components/ui/EmptyState';
import { roundDisclaimer } from '../../lib/disclaimer';
import { businessTypes } from '../profile/basicsMapping';
import {
  achievementsList,
  financialsList,
  ipList,
  priorFundingList,
  risksList,
} from '../profile/itemLists';
import { AboutSection } from './AboutSection';
import { LockedSection } from './LockedSection';
import { ProfileHeader } from './ProfileHeader';
import { RoundCard, RoundProblem, RoundSection } from './RoundView';
import { SavedRows } from './SavedRows';
import { TeamSection } from './TeamSection';
import { TractionSection } from './TractionSection';
import { ProfileProblem, ProfileSkeleton } from './ProfileStates';

// section: the privacy setting that can lock the tab
const tabs = [
  { id: 'overview', label: 'Overview', section: null },
  { id: 'team', label: 'Team', section: 'team' },
  { id: 'traction', label: 'Traction', section: 'traction' },
  { id: 'financials', label: 'Financials', section: 'financials' },
  { id: 'round', label: 'Funding round', section: null },
] as const;
const lockedNames = {
  basics: 'Company details',
  team: 'Team',
  traction: 'Traction',
  financials: 'Financials',
};

// /app/startups/:orgId?tab=team (screen 07). The server leaves out what this viewer may not see.
export default function StartupViewPage() {
  const { orgId = '' } = useParams();
  const [params, setParams] = useSearchParams();
  const { user } = useAuth();
  const startup = useStartup(orgId);
  const rounds = useRounds(orgId);
  const sectors = useSectors().data ?? [];
  const stages = useStages().data ?? [];
  const locations = useLocations().data ?? [];

  if (startup.isError) return <ProfileProblem error={startup.error} what="startup" />;
  if (!startup.data) return <ProfileSkeleton />;

  const { org, profile } = startup.data;
  const isOwn = user?.org?.id === orgId;
  const locked = profile?.locked ?? [];
  const tab = tabs.find((item) => item.id === params.get('tab'))?.id ?? 'overview';
  const basics = profile?.basics;
  const place = locations.find((item) => item.id === basics?.locationId);
  const round =
    rounds.data?.find((item) => item.status === 'OPEN') ??
    rounds.data?.find((item) => item.status === 'DRAFT') ??
    null;
  const gate = (section: keyof typeof lockedNames, content: ReactNode) =>
    locked.includes(section) ? <LockedSection names={[lockedNames[section]]} /> : content;

  const content: Record<(typeof tabs)[number]['id'], () => ReactNode> = {
    overview: () => (
      <>
        {/* what is locked here is named once, in the card on the side */}
        {!locked.includes('traction') && <TractionSection orgId={orgId} />}
        {!locked.includes('team') && <TeamSection orgId={orgId} />}
        {gate(
          'basics',
          profile && (
            <>
              <AboutSection profile={profile} />
              <SavedRows orgId={orgId} config={achievementsList} />
              <SavedRows orgId={orgId} config={ipList} />
            </>
          ),
        )}
      </>
    ),
    team: () => gate('team', <TeamSection orgId={orgId} full />),
    traction: () => gate('traction', <TractionSection orgId={orgId} />),
    financials: () =>
      gate(
        'financials',
        <>
          <SavedRows orgId={orgId} config={financialsList} />
          <SavedRows orgId={orgId} config={priorFundingList} />
          <SavedRows orgId={orgId} config={risksList} />
        </>,
      ),
    round: () =>
      rounds.isError ? (
        <RoundProblem />
      ) : rounds.data ? (
        <RoundSection round={round} />
      ) : (
        <p role="status" className="text-sm text-muted">
          Loading...
        </p>
      ),
  };

  return (
    <>
      <ProfileHeader
        label="Startup profile"
        name={org.name}
        facts={[
          sectors.find((item) => item.id === basics?.sectorId)?.name,
          businessTypes.find(([id]) => id === basics?.businessType)?.[1],
          stages.find((item) => item.id === basics?.stageId)?.label,
          place ? cityName(place) : [org.city, org.state].filter(Boolean).join(', '),
          basics?.foundedYear ? `Founded ${basics.foundedYear}` : null,
        ]}
        action={
          isOwn && (
            <Link to="/app/profile/edit" className={buttonClass('secondary')}>
              Edit profile
            </Link>
          )
        }
        tabs={tabs.map(({ id, label, section }) => ({
          id,
          label: section && locked.includes(section) ? `${label} · locked` : label,
        }))}
        tab={tab}
        onTab={(id) => setParams({ tab: id }, { replace: true })}
      />
      {!profile ? (
        <EmptyState title="Nothing here yet">
          This startup has not filled in its profile.
        </EmptyState>
      ) : (
        <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-4 lg:grid-cols-[minmax(0,1fr)_360px]">
          <div className="flex min-w-0 flex-col gap-4">{content[tab]()}</div>
          <div className="flex min-w-0 flex-col gap-4">
            {isOwn && (
              <p className="text-[13px]">
                This is your own profile, so nothing is locked. Others see only what your privacy
                settings allow.
              </p>
            )}
            {round && <RoundCard round={round} />}
            {/* the round tab already says it in its main column */}
            {rounds.isError && tab !== 'round' && <RoundProblem />}
            {locked.length > 0 && (
              <LockedSection names={locked.map((section) => lockedNames[section])} />
            )}
            <p className="text-xs leading-[1.55] text-muted">{roundDisclaimer}</p>
          </div>
        </div>
      )}
    </>
  );
}
