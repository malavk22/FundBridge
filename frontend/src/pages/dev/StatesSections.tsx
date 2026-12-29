import { useState } from 'react';
import { Button, buttonClass } from '../../components/ui/Button';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { EmptyState } from '../../components/ui/EmptyState';
import { ErrorState } from '../../components/ui/ErrorState';
import { SkeletonRow } from '../../components/ui/Skeleton';
import { useToast } from '../../components/ui/toastContext';
import { Section } from './Section';

export function StatesSection() {
  return (
    <>
      <Section title="Empty state">
        <EmptyState
          title="No shortlists yet"
          action={
            <a href="#" className={buttonClass('primary', 'sm')}>
              Discover startups
            </a>
          }
        >
          Save startups you like and compare them later.
        </EmptyState>
      </Section>
      <Section title="Loading (skeleton)">
        <SkeletonRow widths={['70%', '45%']} />
        <SkeletonRow widths={['55%', '30%']} />
        <SkeletonRow widths={['62%', '37%']} />
      </Section>
      <Section title="Error state">
        <ErrorState
          title="Could not load matches"
          action={
            <Button variant="ghost" size="sm">
              Try again
            </Button>
          }
        >
          The server did not answer. Your filters are saved.
        </ErrorState>
      </Section>
      <ToastsAndDialog />
    </>
  );
}

function ToastsAndDialog() {
  const showToast = useToast();
  const [confirming, setConfirming] = useState(false);

  return (
    <>
      <Section title="Toasts">
        <div className="flex gap-2.5">
          <Button
            variant="ghost"
            size="sm"
            onClick={() =>
              showToast({ message: 'Request sent to Western Seed Fund', undo: () => {} })
            }
          >
            Show success
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() =>
              showToast({ message: 'Could not share folder. Try again.', kind: 'error' })
            }
          >
            Show error
          </Button>
        </div>
      </Section>
      <Section title="Confirm dialog">
        <Button variant="ghost" size="sm" onClick={() => setConfirming(true)}>
          Stop sharing
        </Button>
        <ConfirmDialog
          open={confirming}
          title="Stop sharing Financials?"
          confirmLabel="Stop sharing"
          onConfirm={() => setConfirming(false)}
          onCancel={() => setConfirming(false)}
        >
          Western Seed Fund will lose access right away. Their past views stay in the log.
        </ConfirmDialog>
      </Section>
    </>
  );
}
