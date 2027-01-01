import { useState } from 'react';
import { useSaveStartupPrivacy, type StartupProfile, type Visibility } from '../../api/startups';
import { SegmentedControl } from '../../components/ui/SegmentedControl';

const options = [
  { id: 'PUBLIC', label: 'Everyone' },
  { id: 'VERIFIED_INVESTORS', label: 'Verified investors' },
  { id: 'CONNECTIONS_ONLY', label: 'Connected only' },
];

type Props = {
  orgId: string;
  profile: StartupProfile;
  section: 'basics' | 'team' | 'traction';
  // Only an owner may change who sees what
  isOwner: boolean;
  // The Privacy tab has its own headings
  hideLabel?: boolean;
};

// "Who can see this" for one section. It saves at once, and sends all four settings together.
export function VisibilityControl({ orgId, profile, section, isOwner, hideLabel = false }: Props) {
  const save = useSaveStartupPrivacy(orgId);
  const [error, setError] = useState('');
  const current = profile.visibility;
  if (!current) return null;

  async function change(value: Visibility) {
    if (!current) return;
    setError('');
    try {
      await save.mutateAsync({
        privacyBasics: section === 'basics' ? value : current.basics,
        privacyTeam: section === 'team' ? value : current.team,
        privacyTraction: section === 'traction' ? value : current.traction,
        privacyFinancials: 'CONNECTIONS_ONLY',
      });
    } catch {
      setError('Could not change this. Try again.');
    }
  }

  return (
    <div className="flex max-w-full flex-col items-start gap-1.5 sm:items-end">
      {!hideLabel && (
        <p className="font-mono text-label uppercase tracking-[0.08em] text-muted">
          Who can see this
        </p>
      )}
      {isOwner ? (
        <div className="max-w-full overflow-x-auto">
          <SegmentedControl
            items={options}
            value={current[section]}
            onChange={(id) => change(id as Visibility)}
          />
        </div>
      ) : (
        <p className="text-[13px] text-ink">
          {options.find((option) => option.id === current[section])?.label} (only an owner can
          change this)
        </p>
      )}
      {error && (
        <p role="alert" className="text-xs text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
