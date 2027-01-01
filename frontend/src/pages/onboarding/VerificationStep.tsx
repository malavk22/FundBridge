import { Button } from '../../components/ui/Button';
import { StepActions, StepCard } from './StepCard';

// Step 3: only a suggestion. Uploading the proofs comes with the verification milestone, so the
// only thing to do here is to move on.
export function VerificationStep({
  orgName,
  onBack,
  onSkip,
}: {
  orgName: string;
  onBack: () => void;
  onSkip: () => void;
}) {
  return (
    <StepCard
      label={`Step 3 of 3 · ${orgName}`}
      title="Build trust with a quick check"
      intro="Verified profiles get more replies. You can do this later from the menu."
    >
      <div className="rounded-lg border border-line-soft bg-canvas p-4 text-sm leading-[1.6]">
        <p className="font-medium text-ink">Identity check (L1)</p>
        <p className="mt-1">
          Confirm your email address, add your LinkedIn page and send a photo ID. A reviewer checks
          it, and your profile shows a verified badge.
        </p>
      </div>
      <StepActions
        left={
          <Button variant="ghost" onClick={onBack}>
            Back
          </Button>
        }
      >
        <Button onClick={onSkip}>Skip for now</Button>
      </StepActions>
    </StepCard>
  );
}
