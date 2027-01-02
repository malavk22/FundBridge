import { useState } from 'react';
import { useMoveRound, type Round } from '../../api/rounds';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { FormError } from '../../components/ui/FormError';
import { ApiError } from '../../lib/api';
import { formatRupees } from '../../lib/money';

type Props = { orgId: string; round: Round | null; canEdit: boolean; dirty: boolean };

// What still has to happen before a draft can be opened
function missing(round: Round | null, dirty: boolean): string {
  if (!round) return 'Save the round details to start a draft.';
  if (dirty) return 'Save your changes first.';
  if (round.fundUsage.length === 0) return 'Fill in the use of funds before you open the round.';
  return '';
}

// The status of the round, and the button that moves it on: draft, open, closed. It never goes back.
export function RoundStatusCard({ orgId, round, canEdit, dirty }: Props) {
  const move = useMoveRound(orgId);
  const [asking, setAsking] = useState(false);
  const [error, setError] = useState('');
  const isOpen = round?.status === 'OPEN';
  const todo = isOpen ? (dirty ? 'Save your changes first.' : '') : missing(round, dirty);

  async function confirm() {
    if (!round) return;
    setAsking(false);
    setError('');
    try {
      await move.mutateAsync({ id: round.id, move: isOpen ? 'close' : 'open' });
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : 'Something went wrong. Try again.');
    }
  }

  return (
    <div className="flex flex-col gap-3.5 rounded-xl border border-line bg-white p-5">
      <div className="flex items-center justify-between">
        <p className="font-mono text-label uppercase tracking-[0.08em] text-muted">Round status</p>
        <Badge variant={isOpen ? 'verified' : 'neutral'}>{isOpen ? 'Open' : 'Draft'}</Badge>
      </div>
      {round && (
        <p className="text-[40px] font-light leading-none tracking-[-0.04em] text-ink">
          {formatRupees(BigInt(round.amountPaise))}
        </p>
      )}
      <p className="text-[13px] leading-[1.55]">
        {isOpen
          ? 'Investors can see this round.'
          : 'Only your team can see a draft. You can have one open round at a time.'}
      </p>
      <FormError message={error || undefined} />
      {canEdit && (
        <Button
          variant={isOpen ? 'secondary' : 'primary'}
          disabled={Boolean(todo) || move.isPending}
          onClick={() => setAsking(true)}
        >
          {move.isPending ? 'Please wait...' : isOpen ? 'Close round' : 'Open round'}
        </Button>
      )}
      {canEdit && todo && <p className="text-[13px] text-muted">{todo}</p>}
      <ConfirmDialog
        open={asking}
        title={isOpen ? 'Close this round?' : 'Open this round?'}
        confirmLabel={isOpen ? 'Close round' : 'Open round'}
        onConfirm={confirm}
        onCancel={() => setAsking(false)}
      >
        {isOpen
          ? 'A closed round cannot be changed or opened again.'
          : 'Investors will see it. You can still edit it, but it cannot go back to a draft.'}
      </ConfirmDialog>
    </div>
  );
}
