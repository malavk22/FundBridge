import { useFieldArray, type UseFormReturn } from 'react-hook-form';
import { Button } from '../../components/ui/Button';
import { Field } from '../../components/ui/Field';
import { Input } from '../../components/ui/Input';
import type { FounderForm } from './profileSchemas';

// The two growing lists of the founder form: education and past roles, at most 10 rows each
type Props = { form: UseFormReturn<FounderForm> };

export function EducationFields({ form }: Props) {
  const {
    register,
    control,
    formState: { errors },
  } = form;
  const education = useFieldArray({ control, name: 'education' });
  return (
    <fieldset className="flex flex-col gap-2.5">
      <legend className="mb-1 text-[13px] font-medium text-ink">Education</legend>
      {education.fields.map((row, index) => (
        <div key={row.id} className="grid items-start gap-2 sm:grid-cols-[1fr_1fr_90px_auto]">
          <Field
            label="Degree"
            htmlFor={`education-${index}-degree`}
            error={errors.education?.[index]?.degree?.message}
          >
            <Input id={`education-${index}-degree`} {...register(`education.${index}.degree`)} />
          </Field>
          <Field
            label="Institution"
            htmlFor={`education-${index}-institution`}
            error={errors.education?.[index]?.institution?.message}
          >
            <Input
              id={`education-${index}-institution`}
              {...register(`education.${index}.institution`)}
            />
          </Field>
          <Field
            label="Year"
            htmlFor={`education-${index}-year`}
            error={errors.education?.[index]?.year?.message}
          >
            <Input
              id={`education-${index}-year`}
              inputMode="numeric"
              maxLength={4}
              {...register(`education.${index}.year`)}
            />
          </Field>
          <Button variant="ghost" className="sm:mt-6" onClick={() => education.remove(index)}>
            Remove education {index + 1}
          </Button>
        </div>
      ))}
      {education.fields.length < 10 && (
        <div>
          <Button
            variant="secondary"
            onClick={() => education.append({ degree: '', institution: '', year: '' })}
          >
            + Add education
          </Button>
        </div>
      )}
    </fieldset>
  );
}

export function PastRolesFields({ form }: Props) {
  const {
    register,
    control,
    formState: { errors },
  } = form;
  const pastRoles = useFieldArray({ control, name: 'pastRoles' });
  return (
    <fieldset className="flex flex-col gap-2.5">
      <legend className="mb-1 text-[13px] font-medium text-ink">Past roles</legend>
      {pastRoles.fields.map((row, index) => (
        <div key={row.id} className="grid items-start gap-2 sm:grid-cols-[1fr_1fr_auto]">
          <Field
            label="Company"
            htmlFor={`role-${index}-company`}
            error={errors.pastRoles?.[index]?.company?.message}
          >
            <Input id={`role-${index}-company`} {...register(`pastRoles.${index}.company`)} />
          </Field>
          <Field
            label="Role"
            htmlFor={`role-${index}-title`}
            error={errors.pastRoles?.[index]?.title?.message}
          >
            <Input id={`role-${index}-title`} {...register(`pastRoles.${index}.title`)} />
          </Field>
          <Button variant="ghost" className="sm:mt-6" onClick={() => pastRoles.remove(index)}>
            Remove past role {index + 1}
          </Button>
        </div>
      ))}
      {pastRoles.fields.length < 10 && (
        <div>
          <Button variant="secondary" onClick={() => pastRoles.append({ company: '', title: '' })}>
            + Add past role
          </Button>
        </div>
      )}
    </fieldset>
  );
}
