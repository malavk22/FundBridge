import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useCancelInvite, useInvites, useSendInvite } from '../../api/orgs';
import { Button } from '../../components/ui/Button';
import { Field } from '../../components/ui/Field';
import { FormError } from '../../components/ui/FormError';
import { Input } from '../../components/ui/Input';
import { Select } from '../../components/ui/Select';
import { ListBody } from '../view/ViewCard';
import { permissionLabels, permissionOptions } from './permissions';
import { Done, errorText, SettingsCard } from './SettingsCard';
import { inviteSchema, type InviteForm } from './settingsSchemas';
import { teamRow } from './teamRow';

const shortDate = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short' });

// For owners only: the invite form, and the invites nobody has accepted yet
export function InvitesCard({ orgId }: { orgId: string }) {
  const invites = useInvites(orgId, true);
  const send = useSendInvite(orgId);
  const cancel = useCancelInvite(orgId);
  const [sentTo, setSentTo] = useState<string>();
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<InviteForm>({
    resolver: zodResolver(inviteSchema),
    defaultValues: { email: '', permission: 'EDITOR' },
  });

  async function onSubmit(invite: InviteForm) {
    setSentTo(undefined);
    try {
      await send.mutateAsync(invite);
      setSentTo(invite.email);
      reset();
    } catch (error) {
      setError('root', { message: errorText(error) });
    }
  }

  return (
    <SettingsCard title="Invites">
      <form
        onSubmit={handleSubmit(onSubmit)}
        noValidate
        className="flex flex-col gap-3 border-b border-line-soft px-5 py-[18px]"
      >
        <div className="grid items-start gap-3.5 sm:grid-cols-[minmax(0,1fr)_160px_auto]">
          <Field label="Email" htmlFor="inviteEmail" error={errors.email?.message}>
            <Input
              id="inviteEmail"
              type="email"
              placeholder="name@company.in"
              aria-invalid={!!errors.email}
              aria-describedby={errors.email ? 'inviteEmail-error' : undefined}
              {...register('email')}
            />
          </Field>
          <Field label="Permission" htmlFor="invitePermission">
            <Select id="invitePermission" {...register('permission')}>
              {permissionOptions.map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </Select>
          </Field>
          {/* The top margin is the height of a label, so the button lines up with the inputs */}
          <Button type="submit" disabled={isSubmitting} className="sm:mt-[26px]">
            {isSubmitting ? 'Sending...' : 'Send invite'}
          </Button>
        </div>
        <p className="text-[13px]">
          They get an email with a link that works for 7 days. Inviting the same email again
          replaces the old link.
        </p>
        <FormError message={errors.root?.message} />
        <Done>{sentTo && `✓ Invite sent to ${sentTo}`}</Done>
      </form>
      {cancel.isError && (
        <div className="px-5 pt-4">
          <FormError message={errorText(cancel.error)} />
        </div>
      )}
      <ListBody query={invites} empty="No open invites.">
        {(list) => (
          <ul>
            {list.map((invite) => (
              <li key={invite.id} className={teamRow}>
                <div className="min-w-0 max-sm:col-span-2">
                  <p className="break-all text-sm font-medium text-ink">{invite.email}</p>
                  <p className="mt-0.5 text-[13px]">
                    Link works until {shortDate.format(new Date(invite.expiresAt))}
                  </p>
                </div>
                <span className="text-sm text-ink">{permissionLabels[invite.permission]}</span>
                <Button
                  variant="ghost"
                  size="sm"
                  disabled={cancel.isPending}
                  aria-label={`Cancel the invite to ${invite.email}`}
                  onClick={() => {
                    setSentTo(undefined); // "Invite sent" would be wrong now
                    cancel.mutate(invite.id);
                  }}
                >
                  Cancel
                </Button>
              </li>
            ))}
          </ul>
        )}
      </ListBody>
    </SettingsCard>
  );
}
