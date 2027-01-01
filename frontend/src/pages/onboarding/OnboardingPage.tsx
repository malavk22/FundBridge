import type { ReactNode } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import { useInvestor, type InvestorProfile } from '../../api/investors';
import { useLocations, useSectors, useStages } from '../../api/lookups';
import { useOrg } from '../../api/orgs';
import { useStartup, type StartupProfile } from '../../api/startups';
import { useAuth, type CurrentUser } from '../../auth/AuthContext';
import { ErrorState } from '../../components/ui/ErrorState';
import { InvestorBasicsStep } from './InvestorBasicsStep';
import { OnboardingShell } from './OnboardingShell';
import { OrganisationStep } from './OrganisationStep';
import { StartupBasicsStep } from './StartupBasicsStep';
import { steps, stepPath, type StepId } from './steps';
import { StrengthCard, type StrengthItem } from './StrengthCard';
import { VerificationStep } from './VerificationStep';

const FOUNDER_SIDE = ['FOUNDER_OWNER', 'FOUNDER_MEMBER'];
const INVESTOR_SIDE = ['INVESTOR_OWNER', 'INVESTOR_ANALYST'];

// /app/onboarding/:step. Step 1 is for people without an organisation, steps 2 and 3 need one.
export default function OnboardingPage() {
  const { user } = useAuth();
  const { role, org, fullName } = user as CurrentUser;
  const { step } = useParams();
  const navigate = useNavigate();

  const isStartup = FOUNDER_SIDE.includes(role);
  if (!isStartup && !INVESTOR_SIDE.includes(role)) return <Navigate to="/app" replace />;

  const index = steps.findIndex((item) => item.id === step);
  const wanted = org ? (index < 1 ? 'basics' : steps[index].id) : 'organisation';
  if (step !== wanted) return <Navigate to={stepPath(wanted)} replace />;

  const go = (id: StepId) => navigate(stepPath(id));
  return (
    <Onboarding
      step={wanted}
      isStartup={isStartup}
      orgId={org?.id}
      userName={fullName}
      go={go}
      finish={() => navigate('/app')}
    />
  );
}

type OnboardingProps = {
  step: StepId;
  isStartup: boolean;
  orgId: string | undefined;
  userName: string;
  go: (id: StepId) => void;
  finish: () => void;
};

function Onboarding({ step, isStartup, orgId, userName, go, finish }: OnboardingProps) {
  const org = useOrg(orgId);
  const startup = useStartup(isStartup ? orgId : undefined);
  const investor = useInvestor(isStartup ? undefined : orgId);
  // The lists are read here so the steps can start with them filled in
  const lists = [useLocations(), useSectors(), useStages()];

  const current = steps.findIndex((item) => item.id === step);
  const startupProfile = startup.data?.profile ?? null;
  const investorProfile = investor.data?.profile ?? null;
  const aside = (
    <StrengthCard {...strengthOf(isStartup, Boolean(orgId), startupProfile, investorProfile)} />
  );
  const shell = (content: ReactNode) => (
    <OnboardingShell current={current} userName={userName} aside={aside}>
      {content}
    </OnboardingShell>
  );

  if (step === 'organisation') {
    return shell(<OrganisationStep isStartup={isStartup} onDone={() => go('basics')} />);
  }

  const failed = [org, startup, investor, ...lists].some((query) => query.isError);
  if (failed) {
    return shell(
      <ErrorState title="Could not load this step">
        Check your connection and reload the page.
      </ErrorState>,
    );
  }
  const answer = isStartup ? startup.data : investor.data;
  if (!org.data || !answer || lists.some((query) => !query.data)) {
    return shell(
      <p role="status" className="text-sm text-muted">
        Loading...
      </p>,
    );
  }

  if (step === 'verification') {
    return shell(
      <VerificationStep orgName={org.data.name} onBack={() => go('basics')} onSkip={finish} />,
    );
  }
  return shell(
    isStartup ? (
      <StartupBasicsStep
        org={org.data}
        saved={startupProfile?.basics ?? null}
        onDone={() => go('verification')}
        onLater={finish}
      />
    ) : (
      <InvestorBasicsStep
        org={org.data}
        saved={investorProfile}
        onDone={() => go('verification')}
        onLater={finish}
      />
    ),
  );
}

// The number is the completeness from the server. The list shows what is done and what is still open.
function strengthOf(
  isStartup: boolean,
  hasOrg: boolean,
  startup: StartupProfile | null,
  investor: InvestorProfile | null,
) {
  const basics = startup?.basics;
  const basicsDone = isStartup
    ? Boolean(basics?.sectorId && basics.stageId && basics.businessType)
    : Boolean(investor);
  const items: StrengthItem[] = [
    { label: 'Organisation created', done: hasOrg },
    { label: 'Basics filled', done: basicsDone },
    { label: 'Identity check (L1)', done: false },
    { label: isStartup ? 'Company verified (L2)' : 'Verified investor (L3)', done: false },
  ];
  return {
    value: (isStartup ? startup?.completenessPct : investor?.completenessPct) ?? 0,
    items,
    note: isStartup
      ? 'Complete profiles rank higher in investor searches.'
      : 'Complete profiles are easier for founders to trust.',
  };
}
