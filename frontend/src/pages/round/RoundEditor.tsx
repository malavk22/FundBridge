import { useEffect, useState } from 'react';
import type { Round } from '../../api/rounds';
import { roundDisclaimer } from '../../lib/disclaimer';
import { FundUsageCard } from './FundUsageCard';
import { RoundDetailsCard } from './RoundDetailsCard';
import { RoundStatusCard } from './RoundStatusCard';

type Props = {
  orgId: string;
  round: Round | null;
  canEdit: boolean;
  onDirty: (dirty: boolean) => void;
};

// The two forms on the left, the status and the disclaimer on the right
export function RoundEditor({ orgId, round, canEdit, onDirty }: Props) {
  const [detailsDirty, setDetailsDirty] = useState(false);
  const [usageDirty, setUsageDirty] = useState(false);
  const dirty = detailsDirty || usageDirty;
  useEffect(() => onDirty(dirty), [dirty, onDirty]);

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-5 lg:grid-cols-[minmax(0,1fr)_300px]">
      <div className="flex flex-col gap-5">
        <RoundDetailsCard orgId={orgId} round={round} canEdit={canEdit} onDirty={setDetailsDirty} />
        <FundUsageCard orgId={orgId} round={round} canEdit={canEdit} onDirty={setUsageDirty} />
      </div>
      <div className="flex flex-col gap-5">
        <RoundStatusCard orgId={orgId} round={round} canEdit={canEdit} dirty={dirty} />
        <div className="rounded-xl border border-line bg-white p-5">
          <p className="font-mono text-label uppercase tracking-[0.08em] text-muted">Disclaimer</p>
          <p className="mt-2 text-[13px] leading-[1.55]">{roundDisclaimer}</p>
        </div>
      </div>
    </div>
  );
}
