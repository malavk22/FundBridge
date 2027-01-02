import { Link, Navigate } from 'react-router-dom';
import { useRounds, type Round } from '../../api/rounds';
import { useStartup } from '../../api/startups';
import { useAuth } from '../../auth/AuthContext';
import { buttonClass } from '../../components/ui/Button';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { EmptyState } from '../../components/ui/EmptyState';
import { ErrorState } from '../../components/ui/ErrorState';
import { formatRupees } from '../../lib/money';
import { TabPlaceholder } from '../profile/TabPlaceholder';
import { useUnsavedWarning } from '../profile/useUnsavedWarning';
import { RoundEditor } from './RoundEditor';
import { instruments } from './roundFields';

// /app/round, for the team of a startup: the open round, else the newest draft, else a new one
export default function RoundPage() {
  const { user } = useAuth();
  const orgId = user?.org?.id ?? '';
  const isStartup = user?.org?.kind === 'STARTUP';
  const startup = useStartup(isStartup ? orgId : undefined);
  const rounds = useRounds(isStartup ? orgId : '');
  const { onDirty, blocker } = useUnsavedWarning();
  if (!user?.org || !isStartup) return <Navigate to="/app" replace />;

  if (startup.isError || rounds.isError) {
    return (
      <ErrorState title="Could not load your round">
        Check your connection and reload the page.
      </ErrorState>
    );
  }
  const list = rounds.data ?? [];
  const current =
    list.find((round) => round.status === 'OPEN') ??
    list.find((round) => round.status === 'DRAFT') ??
    null;
  const closed = list.filter((round) => round.status === 'CLOSED');

  return (
    <>
      <p className="font-mono text-label uppercase tracking-[0.08em] text-muted">
        Funding round · {user.org.name}
      </p>
      <h1 className="mb-6 mt-1 text-title text-ink">Your funding round</h1>
      {!startup.data || !rounds.data ? (
        <TabPlaceholder />
      ) : !startup.data.profile ? (
        <EmptyState
          title="Start with the basics"
          action={
            <Link to="/app/profile/edit/basics" className={buttonClass()}>
              Fill in the basics
            </Link>
          }
        >
          A round belongs to a startup profile, so save the Basics tab first.
        </EmptyState>
      ) : (
        <>
          {/* key: after a round is closed, the forms start empty for the next one */}
          <RoundEditor
            key={closed.length}
            orgId={orgId}
            round={current}
            canEdit={user.permission === 'OWNER' || user.permission === 'EDITOR'}
            onDirty={onDirty}
          />
          {closed.length > 0 && <ClosedRounds rounds={closed} />}
        </>
      )}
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

function ClosedRounds({ rounds }: { rounds: Round[] }) {
  return (
    <section className="mt-5 rounded-xl border border-line bg-white p-5 sm:p-6">
      <h2 className="text-[17px] font-semibold text-ink">Closed rounds</h2>
      <ul>
        {rounds.map((round) => (
          <li
            key={round.id}
            className="mt-3 flex flex-wrap justify-between gap-2 border-t border-line-soft pt-3 text-sm"
          >
            <span className="text-ink">
              {formatRupees(BigInt(round.amountPaise))} ·{' '}
              {instruments.find(([id]) => id === round.instrument)?.[1]}
            </span>
            <span className="font-mono text-[13px] text-muted">
              Closed {round.closedAt?.slice(0, 10)}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
