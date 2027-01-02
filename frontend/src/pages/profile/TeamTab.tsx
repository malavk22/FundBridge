import { useState } from 'react';
import { useListChange, useProfileList, type Founder } from '../../api/startups';
import { Button } from '../../components/ui/Button';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { EmptyState } from '../../components/ui/EmptyState';
import { ErrorState } from '../../components/ui/ErrorState';
import { FounderFormCard } from './FounderForm';
import { SectionCard } from './SectionCard';
import type { TabProps } from './tabProps';
import { VisibilityControl } from './VisibilityControl';

type Editing = { founder: Founder | null } | null; // null: the form is closed

// Each founder is saved on its own, so this card has no save bar of its own: the list is always saved.
export function TeamTab({ orgId, profile, canEdit, isOwner, onDirty }: TabProps) {
  const founders = useProfileList<Founder>(orgId, 'founders');
  const { create, update, remove } = useListChange(orgId, 'founders');
  const [editing, setEditing] = useState<Editing>(null);
  const [deleting, setDeleting] = useState<Founder | null>(null);
  const [error, setError] = useState('');

  async function save(body: object) {
    if (editing?.founder) await update.mutateAsync({ id: editing.founder.id, body });
    else await create.mutateAsync(body);
    setEditing(null);
  }

  async function confirmDelete() {
    if (!deleting) return;
    try {
      await remove.mutateAsync(deleting.id);
      setError('');
    } catch {
      setError('Could not remove the founder. Try again.');
    }
    setDeleting(null);
  }

  const equityTotal = (founders.data ?? []).reduce(
    (sum, founder) => sum + (founder.equityPct ?? 0),
    0,
  );
  return (
    <SectionCard
      id="team"
      visibility={
        <VisibilityControl orgId={orgId} profile={profile!} section="team" isOwner={isOwner} />
      }
      error={error}
    >
      {founders.isError && (
        <ErrorState title="Could not load the team">Reload the page to try again.</ErrorState>
      )}
      {founders.data?.length === 0 && !editing && (
        <EmptyState title="No founders yet">Add the people who started this company.</EmptyState>
      )}
      <ul className="flex flex-col gap-2.5">
        {founders.data?.map((founder) =>
          editing?.founder?.id === founder.id ? (
            <li key={founder.id}>
              <FounderFormCard
                founder={founder}
                onSave={save}
                onCancel={() => setEditing(null)}
                onDirty={onDirty}
              />
            </li>
          ) : (
            <li
              key={founder.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-line px-4 py-3"
            >
              <div>
                <p className="text-[15px] font-semibold text-ink">{founder.fullName}</p>
                <p className="text-[13px]">
                  {founder.roleTitle}
                  {founder.equityPct !== null && ` · ${founder.equityPct}% equity`}
                  {!founder.isFullTime && ' · part time'}
                </p>
                {founder.education?.length ? (
                  <p className="text-[13px]">
                    {founder.education
                      .map((row) => `${row.degree}, ${row.institution} ${row.year}`)
                      .join(' · ')}
                  </p>
                ) : null}
                {founder.pastRoles?.length ? (
                  <p className="text-[13px]">
                    Before:{' '}
                    {founder.pastRoles.map((row) => `${row.title} at ${row.company}`).join(' · ')}
                  </p>
                ) : null}
              </div>
              {canEdit && (
                <div className="flex gap-2">
                  <Button variant="ghost" onClick={() => setEditing({ founder })}>
                    Edit {founder.fullName}
                  </Button>
                  <Button variant="ghost" onClick={() => setDeleting(founder)}>
                    Remove {founder.fullName}
                  </Button>
                </div>
              )}
            </li>
          ),
        )}
      </ul>
      {editing && !editing.founder && (
        <FounderFormCard
          founder={null}
          onSave={save}
          onCancel={() => setEditing(null)}
          onDirty={onDirty}
        />
      )}
      {founders.data && founders.data.length > 0 && (
        <p className="text-[13px] text-muted">
          Founders together hold {Math.round(equityTotal * 100) / 100}% of the equity.
        </p>
      )}
      {canEdit && !editing && (
        <div>
          <Button variant="secondary" onClick={() => setEditing({ founder: null })}>
            + Add founder
          </Button>
        </div>
      )}
      <ConfirmDialog
        open={deleting !== null}
        title="Remove this founder?"
        confirmLabel="Remove"
        onConfirm={confirmDelete}
        onCancel={() => setDeleting(null)}
      >
        {deleting?.fullName} will no longer be shown on your profile.
      </ConfirmDialog>
    </SectionCard>
  );
}
