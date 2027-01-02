import { useSessions, useSignOut, type Session } from '../../api/settings';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { FormError } from '../../components/ui/FormError';
import { deviceName } from '../../lib/device';
import { timeAgo } from '../../lib/timeAgo';
import { ListBody } from '../view/ViewCard';
import { errorText, SettingsCard } from './SettingsCard';

// Fixed columns on the right, so the heading and every row line up. The address is hidden on phones.
const row =
  'grid grid-cols-[minmax(0,1fr)_110px] items-center gap-x-4 gap-y-1 border-b border-line-soft px-5 sm:grid-cols-[minmax(0,1fr)_160px_130px_110px]';

export function SessionsCard() {
  const sessions = useSessions();
  const signOut = useSignOut();
  const others = sessions.data?.some((session) => !session.current);

  return (
    <SettingsCard title="Active sessions">
      <div
        className={`${row} hidden py-[11px] font-mono text-label uppercase tracking-[0.04em] text-muted sm:grid`}
      >
        <span>Device</span>
        <span>IP address</span>
        <span>Last active</span>
      </div>
      <ListBody query={sessions} empty="No active sessions.">
        {(list) => (
          <ul>
            {list.map((session) => (
              <SessionRow
                key={session.id}
                session={session}
                busy={signOut.isPending}
                onSignOut={() => signOut.mutate(session.id)}
              />
            ))}
          </ul>
        )}
      </ListBody>
      {(others || signOut.isError) && (
        <div className="flex flex-col items-start gap-3 px-5 py-3.5">
          <FormError message={signOut.isError ? errorText(signOut.error) : undefined} />
          {others && (
            <Button
              variant="ghost"
              size="sm"
              disabled={signOut.isPending}
              onClick={() => signOut.mutate(null)}
            >
              Sign out of all other sessions
            </Button>
          )}
        </div>
      )}
    </SettingsCard>
  );
}

type SessionRowProps = { session: Session; busy: boolean; onSignOut: () => void };

function SessionRow({ session, busy, onSignOut }: SessionRowProps) {
  const device = deviceName(session.userAgent);
  const lastActive = session.current ? 'Now' : timeAgo(session.lastActiveAt);
  const timeClass = `font-mono text-xs uppercase ${session.current ? 'text-green-ink' : 'text-muted'}`;
  return (
    <li className={`${row} min-h-[62px] py-3 text-sm text-ink last:border-b-0`}>
      <div className="min-w-0">
        <p className="font-medium">{device}</p>
        <p className={`mt-1 sm:hidden ${timeClass}`}>{lastActive}</p>
      </div>
      <span className="hidden break-all sm:block">{session.ip ?? 'Unknown'}</span>
      <span className={`hidden sm:block ${timeClass}`}>{lastActive}</span>
      <div>
        {session.current ? (
          <Badge>This device</Badge>
        ) : (
          <Button
            variant="ghost"
            size="sm"
            disabled={busy}
            aria-label={`Sign out ${device}`}
            onClick={onSignOut}
          >
            Sign out
          </Button>
        )}
      </div>
    </li>
  );
}
