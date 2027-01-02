import { useState } from 'react';
import {
  useChangePermission,
  useMembers,
  useRemoveMember,
  type Member,
  type Permission,
} from '../../api/orgs';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { FormError } from '../../components/ui/FormError';
import { Select } from '../../components/ui/Select';
import { ListBody } from '../view/ViewCard';
import { InvitesCard } from './InvitesCard';
import { permissionLabels, permissionOptions } from './permissions';
import { errorText, SettingsCard } from './SettingsCard';
import { teamRow } from './teamRow';

type TeamTabProps = { orgId: string; userId: string; isOwner: boolean };

export function TeamTab({ orgId, userId, isOwner }: TeamTabProps) {
  const members = useMembers(orgId);
  const change = useChangePermission(orgId);
  const remove = useRemoveMember(orgId);
  const [removing, setRemoving] = useState<Member | null>(null);
  const error = change.error ?? remove.error;

  function confirmRemove() {
    if (removing) remove.mutate(removing.id);
    setRemoving(null);
  }

  return (
    <>
      <SettingsCard title="Members">
        {error && (
          <div className="px-5 pt-4">
            <FormError message={errorText(error)} />
          </div>
        )}
        <ListBody query={members} empty="No members yet.">
          {(list) => (
            <ul>
              {list.map((member) => (
                <li key={member.id} className={teamRow}>
                  <div className="min-w-0 max-sm:col-span-2">
                    <p className="break-words text-sm font-medium text-ink">{member.fullName}</p>
                    <p className="mt-0.5 break-all text-[13px]">{member.email}</p>
                  </div>
                  {/* Nobody changes or removes themselves here, so an owner cannot lock themselves out */}
                  {isOwner && member.userId !== userId ? (
                    <>
                      <Select
                        aria-label={`Permission of ${member.fullName}`}
                        value={member.permission}
                        disabled={change.isPending}
                        onChange={(event) =>
                          change.mutate({
                            id: member.id,
                            permission: event.target.value as Permission,
                          })
                        }
                        className="py-2"
                      >
                        {permissionOptions.map(([value, label]) => (
                          <option key={value} value={value}>
                            {label}
                          </option>
                        ))}
                      </Select>
                      <Button
                        variant="ghost"
                        size="sm"
                        disabled={remove.isPending}
                        aria-label={`Remove ${member.fullName}`}
                        onClick={() => setRemoving(member)}
                      >
                        Remove
                      </Button>
                    </>
                  ) : (
                    <>
                      <span className="text-sm text-ink">
                        {permissionLabels[member.permission]}
                      </span>
                      <span>{member.userId === userId && <Badge>You</Badge>}</span>
                    </>
                  )}
                </li>
              ))}
            </ul>
          )}
        </ListBody>
        <p className="border-t border-line-soft px-5 py-3.5 text-[13px]">
          Owners manage the team. Editors change the profile and the rounds. Viewers can only read.
        </p>
      </SettingsCard>
      {isOwner && <InvitesCard orgId={orgId} />}
      <ConfirmDialog
        open={removing !== null}
        title={`Remove ${removing?.fullName ?? ''}?`}
        confirmLabel="Remove"
        onConfirm={confirmRemove}
        onCancel={() => setRemoving(null)}
      >
        They keep their own account, but lose access to this organisation at once.
      </ConfirmDialog>
    </>
  );
}
