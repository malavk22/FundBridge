import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useAcceptInvite, useInvitePreview } from '../../api/orgs';
import { useAuth } from '../../auth/AuthContext';
import { Button, buttonClass } from '../../components/ui/Button';
import { FormError } from '../../components/ui/FormError';
import { AuthHeading } from '../auth/AuthHeading';
import { ApiError } from '../../lib/api';

// What the server's answer means for the person. Anything else shows the server's own message.
const problems: Record<string, string> = {
  INVALID_TOKEN: 'This invite is invalid or has expired. Ask the owner to send you a new one.',
  INVITE_EMAIL_MISMATCH:
    'This invite was sent to a different email address. Log in with the address it was sent to.',
  ACCOUNT_TYPE_MISMATCH:
    'This invite is for a different type of account: founders join startups and investors join investor firms.',
  ALREADY_IN_ORG: 'You already belong to an organisation, so you cannot join another one.',
};

const roleText = {
  OWNER: 'full control (owner)',
  EDITOR: 'permission to edit',
  VIEWER: 'view-only access',
};

// /invite/:token, the link in the invite email. Joining needs a login with the invited address.
export default function InvitePage() {
  const { token = '' } = useParams();
  const navigate = useNavigate();
  const { user, loading, refreshUser } = useAuth();
  const accept = useAcceptInvite();
  const preview = useInvitePreview(token);
  const [problem, setProblem] = useState<string>();

  async function onAccept() {
    setProblem(undefined);
    try {
      await accept.mutateAsync(token);
      await refreshUser();
      navigate('/app', { replace: true });
    } catch (error) {
      const known = error instanceof ApiError ? problems[error.code] : undefined;
      setProblem(
        known ?? (error instanceof ApiError ? error.message : 'Something went wrong. Try again.'),
      );
    }
  }

  if (loading) {
    return (
      <p role="status" className="text-sm text-muted">
        Loading...
      </p>
    );
  }

  // The server answers 404 for a token that is wrong, used or expired
  if (preview.isError) {
    return (
      <>
        <AuthHeading label="Team invite" title="Invite not valid" />
        <p className="text-sm">{problems.INVALID_TOKEN}</p>
      </>
    );
  }
  if (!preview.data) {
    return (
      <p role="status" className="text-sm text-muted">
        Loading...
      </p>
    );
  }

  return (
    <>
      <AuthHeading label="Team invite" title={`Join ${preview.data.orgName}`}>
        You were invited to join {preview.data.orgName} on FundBridge, with{' '}
        {roleText[preview.data.permission]}.
      </AuthHeading>
      {user ? (
        <div className="flex flex-col gap-4">
          <FormError message={problem} />
          <p className="text-sm">
            Logged in as <span className="font-medium text-ink">{user.email}</span>. The invite only
            works for the address it was sent to.
          </p>
          <div className="flex flex-wrap gap-2.5">
            <Button onClick={onAccept} disabled={accept.isPending}>
              {accept.isPending ? 'Joining...' : 'Accept invite'}
            </Button>
            <Link to="/app" className={buttonClass('ghost')}>
              Not now
            </Link>
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          <p className="text-sm">
            Log in with the email address this invite was sent to, then open the link again. New to
            FundBridge? Create an account with that address first.
          </p>
          <div className="flex flex-wrap gap-2.5">
            <Link to="/login" state={{ from: `/invite/${token}` }} className={buttonClass()}>
              Log in
            </Link>
            <Link
              to="/register"
              state={{ from: `/invite/${token}` }}
              className={buttonClass('ghost')}
            >
              Create account
            </Link>
          </div>
        </div>
      )}
    </>
  );
}
