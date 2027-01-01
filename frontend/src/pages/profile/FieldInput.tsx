import { Checkbox } from '../../components/ui/Checkbox';
import { Field } from '../../components/ui/Field';
import { Input } from '../../components/ui/Input';
import { Select } from '../../components/ui/Select';
import { Textarea } from '../../components/ui/Textarea';
import type { FieldSpec } from './itemLists';

type Props = {
  idPrefix: string; // makes the input ids unique on the page
  field: FieldSpec;
  value: string | boolean;
  problem?: string;
  onChange: (name: string, value: string | boolean) => void;
};

const moneyKinds = ['lakh', 'crore', 'number', 'decimal'];

// One input for a FieldSpec, with its label and its error
export function FieldInput({ idPrefix, field, value, problem, onChange }: Props) {
  const id = `${idPrefix}-${field.name}`;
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
      <Field label={field.label} htmlFor={id} hint={field.hint} error={problem}>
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
            inputMode={moneyKinds.includes(field.kind) ? 'decimal' : undefined}
            placeholder={field.placeholder}
            onChange={(e) => onChange(field.name, e.target.value)}
          />
        )}
      </Field>
    </div>
  );
}
