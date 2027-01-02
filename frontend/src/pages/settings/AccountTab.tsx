import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { updateName } from '../../api/settings';
import { useAuth, type CurrentUser } from '../../auth/AuthContext';
import { Button } from '../../components/ui/Button';
import { Field } from '../../components/ui/Field';
import { FormError } from '../../components/ui/FormError';
import { Input } from '../../components/ui/Input';
import { Facts } from '../view/ViewCard';
import { permissionLabels } from './permissions';
import { Done, errorText, SettingsCard } from './SettingsCard';
import { nameSchema, type NameForm } from './settingsSchemas';

export function AccountTab({ user }: { user: CurrentUser }) {
  const { refreshUser } = useAuth();
  const [saved, setSaved] = useState(false);
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<NameForm>({
    resolver: zodResolver(nameSchema),
    defaultValues: { fullName: user.fullName },
  });

  async function onSubmit({ fullName }: NameForm) {
    setSaved(false);
    try {
      await updateName(fullName);
      await refreshUser();
      setSaved(true);
    } catch (error) {
      setError('root', { message: errorText(error) });
    }
  }

  return (
    <>
      <SettingsCard title="Your details">
        <form
          onSubmit={handleSubmit(onSubmit)}
          noValidate
          className="flex flex-col items-start gap-4 px-5 py-[18px]"
        >
          <FormError message={errors.root?.message} />
          <div className="grid w-full items-start gap-3.5 sm:grid-cols-2">
            <Field label="Full name" htmlFor="fullName" error={errors.fullName?.message}>
              <Input
                id="fullName"
                autoComplete="name"
                aria-invalid={!!errors.fullName}
                aria-describedby={errors.fullName ? 'fullName-error' : undefined}
                {...register('fullName', { onChange: () => setSaved(false) })}
              />
            </Field>
            <Field label="Email" htmlFor="email" hint="You log in with this email.">
              <Input id="email" value={user.email} readOnly className="!bg-canvas" />
            </Field>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? 'Saving...' : 'Save name'}
            </Button>
            <Done>{saved && '✓ Saved'}</Done>
          </div>
        </form>
      </SettingsCard>
      {user.org && (
        <SettingsCard title="Organisation">
          <div className="px-5 py-[18px]">
            <Facts
              items={[
                ['Name', user.org.name],
                ['Type', user.org.kind === 'STARTUP' ? 'Startup' : 'Investor'],
                ['Your permission', user.permission && permissionLabels[user.permission]],
              ]}
            />
          </div>
        </SettingsCard>
      )}
    </>
  );
}
