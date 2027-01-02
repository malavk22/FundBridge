import type { ReactNode } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { useInvestor, type InvestorProfile } from '../../api/investors';
import { useProfileList } from '../../api/startups';
import { useAuth } from '../../auth/AuthContext';
import { Badge } from '../../components/ui/Badge';
import { buttonClass } from '../../components/ui/Button';
import { EmptyState } from '../../components/ui/EmptyState';
import { formatRupees } from '../../lib/money';
import { fieldTabs } from '../investor/investorFields';
import { exitsList } from '../investor/investorLists';
import type { Item } from '../profile/itemLists';
import { InvestorPortfolio } from './InvestorPortfolio';
import { InvestorThesis } from './InvestorThesis';
import { ProfileHeader } from './ProfileHeader';
import { ProfileProblem, ProfileSkeleton } from './ProfileStates';
import { SavedRows } from './SavedRows';
import { Facts, ViewCard } from './ViewCard';

const tabs = [
  { id: 'overview', label: 'Overview' },
  { id: 'thesis', label: 'Thesis' },
  { id: 'portfolio', label: 'Portfolio' },
  { id: 'exits', label: 'Exits' },
  { id: 'process', label: 'Process' },
] as const;

// The words of a select on the edit page: optionOf('process', 'boardSeat', 'NEVER') -> "Never"
function optionOf(tab: keyof typeof fieldTabs, name: string, value: unknown) {
  const field = fieldTabs[tab].fields.find((item) => item.name === name);
  return field?.options?.find(([id]) => id === value)?.[1];
}

// /app/investors/:orgId?tab=thesis (screen 08). Investor profiles are open to every logged-in user.
export default function InvestorViewPage() {
  const { orgId = '' } = useParams();
  const [params, setParams] = useSearchParams();
  const { user } = useAuth();
  const investor = useInvestor(orgId);

  if (investor.isError) return <ProfileProblem error={investor.error} what="investor" />;
  if (!investor.data) return <ProfileSkeleton />;

  const { org, profile } = investor.data;
  const isOwn = user?.org?.id === orgId;
  const tab = tabs.find((item) => item.id === params.get('tab'))?.id ?? 'overview';
  const content: Record<(typeof tabs)[number]['id'], (p: InvestorProfile) => ReactNode> = {
    overview: (p) => (
      <>
        <InvestorThesis profile={p} />
        <InvestorPortfolio orgId={orgId} />
      </>
    ),
    thesis: (p) => <InvestorThesis profile={p} full />,
    portfolio: () => <InvestorPortfolio orgId={orgId} />,
    exits: () => <Exits orgId={orgId} />,
    process: (p) => <Process profile={p} />,
  };

  return (
    <>
      <ProfileHeader
        label="Investor profile"
        name={org.name}
        facts={[
          profile && optionOf('basics', 'investorType', profile.investorType),
          [org.city, org.state].filter(Boolean).join(', '),
          profile?.yearsInvesting != null && `${profile.yearsInvesting} years investing`,
        ].map((fact) => fact || null)}
        badges={
          profile && (
            <Badge variant={profile.openToInvest ? 'verified' : 'neutral'}>
              {profile.openToInvest ? 'Open to invest' : 'Not investing now'}
            </Badge>
          )
        }
        action={
          isOwn && (
            <Link to="/app/profile/edit" className={buttonClass('secondary')}>
              Edit profile
            </Link>
          )
        }
        tabs={[...tabs]}
        tab={tab}
        onTab={(id) => setParams({ tab: id }, { replace: true })}
      />
      {!profile ? (
        <EmptyState title="Nothing here yet">This investor has not filled in a profile.</EmptyState>
      ) : (
        <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-4 lg:grid-cols-[minmax(0,1fr)_360px]">
          <div className="flex min-w-0 flex-col gap-4">{content[tab](profile)}</div>
          <AtAGlance profile={profile} />
        </div>
      )}
    </>
  );
}

function AtAGlance({ profile }: { profile: InvestorProfile }) {
  const cheque = profile.typicalChequePaise as string | null;
  const days = profile.typicalTimelineDays as number | null;
  const rows = [
    ['Typical cheque', cheque && formatRupees(BigInt(cheque))],
    ['Yearly budget', optionOf('ticket', 'yearlyBudgetBand', profile.yearlyBudgetBand)],
    ['Deals per year', profile.dealsPerYear as number | null],
    ['Leads rounds', profile.leadsRounds ? 'Yes' : 'No'],
    ['Board seat', optionOf('process', 'boardSeat', profile.boardSeat)],
    ['First call to money', days && `${days} days`],
  ];
  return (
    <ViewCard title="At a glance">
      <dl className="px-5">
        {rows.map(([label, value]) => (
          <div
            key={label}
            className="flex items-baseline justify-between gap-4 border-b border-line-soft py-3.5 text-sm last:border-b-0"
          >
            <dt>{label}</dt>
            <dd className="text-right text-[17px] text-ink">{value ?? '–'}</dd>
          </div>
        ))}
      </dl>
    </ViewCard>
  );
}

function Exits({ orgId }: { orgId: string }) {
  const portfolio = useProfileList<Item>(orgId, 'portfolio', 'investors');
  return <SavedRows orgId={orgId} config={exitsList(portfolio.data ?? [])} />;
}

function Process({ profile }: { profile: InvestorProfile }) {
  const text = (name: string) => profile[name] as string | null;
  const items: [string, ReactNode][] = [
    ['How they decide', text('decisionProcess')],
    ['Documents they usually need', text('docsUsuallyNeeded')],
    ['Typical terms', text('typicalTerms')],
    ['Follow-on policy', text('followOnPolicy')],
    ['Areas of expertise', (profile.expertise as string[]).join(', ')],
  ];
  return (
    <ViewCard title="Process">
      <div className="p-5">
        {items.some(([, value]) => value) ? (
          <Facts items={items} />
        ) : (
          <p className="text-sm">Nothing added yet.</p>
        )}
      </div>
    </ViewCard>
  );
}
