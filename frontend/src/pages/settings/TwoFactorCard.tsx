import { useState } from 'react';
import { startTotp } from '../../api/settings';
import { useAuth } from '../../auth/AuthContext';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { FormError } from '../../components/ui/FormError';
import { BackupCodes } from './BackupCodes';
import { errorText, SettingsCard } from './SettingsCard';
import { TotpSetup } from './TotpSetup';
import { TotpTurnOff } from './TotpTurnOff';

// Off: "Turn on" -> key and code (TotpSetup) -> backup codes, shown once. On: "Turn off" -> password and code.
export function TwoFactorCard() {
  const { user, refreshUser } = useAuth();
  const isOn = Boolean(user?.totpEnabled);
  const [otpauthUrl, setOtpauthUrl] = useState<string | null>(null);
  const [backupCodes, setBackupCodes] = useState<string[] | null>(null);
  const [turningOff, setTurningOff] = useState(false);
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState<string>();

  async function start() {
    setStarting(true);
    setError(undefined);
    try {
      setOtpauthUrl((await startTotp()).otpauthUrl);
    } catch (problem) {
      setError(errorText(problem));
    } finally {
      setStarting(false);
    }
  }

  // The change already worked, so a failed refresh only means the badge is late
  const updateBadge = () => refreshUser().catch(() => {});

  function content() {
    if (backupCodes) return <BackupCodes codes={backupCodes} onDone={() => setBackupCodes(null)} />;
    if (otpauthUrl) {
      return (
        <TotpSetup
          otpauthUrl={otpauthUrl}
          onCancel={() => setOtpauthUrl(null)}
          onEnabled={(codes) => {
            setBackupCodes(codes);
            setOtpauthUrl(null);
            updateBadge();
          }}
        />
      );
    }
    if (turningOff) {
      return (
        <TotpTurnOff
          onCancel={() => setTurningOff(false)}
          onDisabled={async () => {
            await updateBadge();
            setTurningOff(false);
          }}
        />
      );
    }
    return (
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="min-w-0">
          <p className="text-[15px] font-medium text-ink">Authenticator app</p>
          <p className="mt-1 text-[13px]">
            {isOn
              ? 'Login asks for a 6 digit code from your app.'
              : 'Ask for a code from your phone at every login, as well as the password.'}
          </p>
        </div>
        {isOn ? (
          <Button variant="danger" size="sm" onClick={() => setTurningOff(true)}>
            Turn off
          </Button>
        ) : (
          <Button variant="ghost" size="sm" onClick={start} disabled={starting}>
            {starting ? 'Starting...' : 'Turn on'}
          </Button>
        )}
      </div>
    );
  }

  return (
    <SettingsCard
      title="Two-factor authentication"
      badge={<Badge variant={isOn ? 'verified' : 'neutral'}>{isOn ? '✓ On' : 'Off'}</Badge>}
    >
      <div className="flex flex-col gap-4 px-5 py-[18px]">
        <FormError message={error} />
        {content()}
      </div>
    </SettingsCard>
  );
}
