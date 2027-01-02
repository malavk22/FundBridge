import { useState } from 'react';
import { useListChange, useProfileList } from '../../api/startups';
import { Button } from '../../components/ui/Button';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { ErrorState } from '../../components/ui/ErrorState';
import { FormError } from '../../components/ui/FormError';
import { ApiError } from '../../lib/api';
import { FieldInput } from './FieldInput';
import { bodyOf, emptyValues, problemsIn, valuesOf, type Values } from './itemForm';
import type { Item, ListConfig } from './itemLists';
import { useReportDirty } from './useReportDirty';

type Props = {
  orgId: string;
  config: ListConfig;
  canEdit: boolean;
  onDirty: (dirty: boolean) => void;
};

// A list of rows with Add, Edit and Remove. Every change is saved at once, like the founders.
export function ItemList({ orgId, config, canEdit, onDirty }: Props) {
  const items = useProfileList<Item>(orgId, config.path, config.owner);
  const { create, update, remove } = useListChange(orgId, config.path, config.owner);
  const [editing, setEditing] = useState<{ item: Item | null } | null>(null);
  const [deleting, setDeleting] = useState<Item | null>(null);
  const [error, setError] = useState('');

  async function save(body: object) {
    if (editing?.item) await update.mutateAsync({ id: editing.item.id, body });
    else await create.mutateAsync(body);
    setEditing(null);
  }

  async function confirmDelete() {
    if (!deleting) return;
    try {
      await remove.mutateAsync(deleting.id);
      setError('');
    } catch {
      setError('Could not remove this. Try again.');
    }
    setDeleting(null);
  }

  return (
    <div className="flex flex-col gap-3">
      <h2 className="text-[17px] font-semibold text-ink">{config.title}</h2>
      <FormError message={error} />
      {items.isError && (
        <ErrorState title="Could not load this list">Reload the page to try again.</ErrorState>
      )}
      {items.data?.length === 0 && !editing && <p className="text-sm">{config.empty}</p>}
      <ul className="flex flex-col gap-2.5">
        {items.data?.map((item) => {
          const { title, detail } = config.summary(item);
          return editing?.item?.id === item.id ? (
            <li key={item.id}>
              <ItemForm
                config={config}
                item={item}
                onSave={save}
                onCancel={() => setEditing(null)}
                onDirty={onDirty}
              />
            </li>
          ) : (
            <li
              key={item.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-line px-4 py-3"
            >
              <div className="min-w-0">
                <p className="text-[15px] font-semibold text-ink">{title}</p>
                {detail && <p className="line-clamp-2 text-[13px]">{detail}</p>}
              </div>
              {canEdit && (
                <div className="flex gap-2">
                  <Button
                    variant="ghost"
                    aria-label={`Edit ${title}`}
                    onClick={() => setEditing({ item })}
                  >
                    Edit
                  </Button>
                  <Button
                    variant="ghost"
                    aria-label={`Remove ${title}`}
                    onClick={() => setDeleting(item)}
                  >
                    Remove
                  </Button>
                </div>
              )}
            </li>
          );
        })}
      </ul>
      {editing && !editing.item && (
        <ItemForm
          config={config}
          item={null}
          onSave={save}
          onCancel={() => setEditing(null)}
          onDirty={onDirty}
        />
      )}
      {canEdit && !editing && (
        <div>
          <Button variant="secondary" onClick={() => setEditing({ item: null })}>
            + Add {config.noun}
          </Button>
        </div>
      )}
      <ConfirmDialog
        open={deleting !== null}
        title="Remove this row?"
        confirmLabel="Remove"
        onConfirm={confirmDelete}
        onCancel={() => setDeleting(null)}
      >
        It will no longer be shown on your profile.
      </ConfirmDialog>
    </div>
  );
}

type FormProps = {
  config: ListConfig;
  item: Item | null; // null: a new row
  onSave: (body: object) => Promise<unknown>;
  onCancel: () => void;
  onDirty: (dirty: boolean) => void;
};

function ItemForm({ config, item, onSave, onCancel, onDirty }: FormProps) {
  const start = item ? valuesOf(config.fields, item) : emptyValues(config.fields);
  const [values, setValues] = useState<Values>(start);
  const [problems, setProblems] = useState<Record<string, string>>({});
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  useReportDirty(onDirty, JSON.stringify(values) !== JSON.stringify(start));

  async function submit() {
    const found = problemsIn(config.fields, values);
    setProblems(found);
    if (Object.keys(found).length > 0) return;
    setSaving(true);
    setError('');
    try {
      await onSave(bodyOf(config.fields, values, item));
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : 'Something went wrong. Try again.');
      setSaving(false);
    }
  }

  const set = (name: string, value: string | boolean) =>
    setValues((current) => ({ ...current, [name]: value }));
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        void submit();
      }}
      noValidate
      className="flex flex-col gap-4 rounded-lg border border-line bg-canvas p-4"
    >
      <FormError message={error} />
      <div className="grid gap-4 sm:grid-cols-2">
        {/* a field that only belongs to a new row (createOnly) is not shown when changing a row */}
        {config.fields
          .filter((field) => !(item && field.createOnly))
          .map((field) => (
            <FieldInput
              key={field.name}
              idPrefix={config.path}
              field={field}
              value={values[field.name]}
              problem={problems[field.name]}
              onChange={set}
            />
          ))}
      </div>
      <div className="flex gap-2.5">
        <Button type="submit" disabled={saving}>
          {saving ? 'Saving...' : item ? 'Save changes' : `Add ${config.noun}`}
        </Button>
        <Button variant="ghost" onClick={onCancel}>
          Cancel
        </Button>
      </div>
    </form>
  );
}
