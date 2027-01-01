import { useState } from 'react';
import { useListChange, useStartupList } from '../../api/startups';
import { Button } from '../../components/ui/Button';
import { Checkbox } from '../../components/ui/Checkbox';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { ErrorState } from '../../components/ui/ErrorState';
import { Field } from '../../components/ui/Field';
import { FormError } from '../../components/ui/FormError';
import { Input } from '../../components/ui/Input';
import { Select } from '../../components/ui/Select';
import { Textarea } from '../../components/ui/Textarea';
import { ApiError } from '../../lib/api';
import {
  bodyOf,
  emptyValues,
  problemsIn,
  valuesOf,
  type FieldSpec,
  type Item,
  type ListConfig,
  type Values,
} from './itemLists';
import { useReportDirty } from './useReportDirty';

type Props = {
  orgId: string;
  config: ListConfig;
  canEdit: boolean;
  onDirty: (dirty: boolean) => void;
};

// A list of rows with Add, Edit and Remove. Every change is saved at once, like the founders.
export function ItemList({ orgId, config, canEdit, onDirty }: Props) {
  const items = useStartupList<Item>(orgId, config.path);
  const { create, update, remove } = useListChange(orgId, config.path);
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
                  <Button variant="ghost" onClick={() => setEditing({ item })}>
                    Edit {title}
                  </Button>
                  <Button variant="ghost" onClick={() => setDeleting(item)}>
                    Remove {title}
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
      await onSave(bodyOf(config.fields, values));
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
        {config.fields.map((field) => (
          <FieldInput
            key={field.name}
            config={config}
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

type InputProps = {
  config: ListConfig;
  field: FieldSpec;
  value: string | boolean;
  problem?: string;
  onChange: (name: string, value: string | boolean) => void;
};

function FieldInput({ config, field, value, problem, onChange }: InputProps) {
  const id = `${config.path}-${field.name}`;
  if (field.kind === 'checkbox') {
    return (
      <Checkbox checked={value === true} onChange={(e) => onChange(field.name, e.target.checked)}>
        {field.label}
      </Checkbox>
    );
  }
  const text = String(value);
  const common = { id, value: text, 'aria-invalid': !!problem };
  const wide = field.kind === 'textarea' ? 'sm:col-span-2' : '';
  return (
    <div className={wide}>
      <Field label={field.label} htmlFor={id} error={problem}>
        {field.kind === 'textarea' ? (
          <Textarea rows={3} {...common} onChange={(e) => onChange(field.name, e.target.value)} />
        ) : field.kind === 'select' ? (
          <Select {...common} onChange={(e) => onChange(field.name, e.target.value)}>
            <option value="">Choose one</option>
            {field.options?.map(([id2, name]) => (
              <option key={id2} value={id2}>
                {name}
              </option>
            ))}
          </Select>
        ) : (
          <Input
            {...common}
            type={field.kind === 'date' ? 'date' : 'text'}
            inputMode={field.kind === 'lakh' || field.kind === 'crore' ? 'decimal' : undefined}
            placeholder={field.placeholder}
            onChange={(e) => onChange(field.name, e.target.value)}
          />
        )}
      </Field>
    </div>
  );
}
