import { zodResolver } from '@hookform/resolvers/zod';
import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { changePassword, sessionsKey } from '../../api/settings';
import { Button } from '../../components/ui/Button';
import { Field } from '../../components/ui/Field';
import { FormError } from '../../components/ui/FormError';
import { PasswordInput } from '../../components/ui/PasswordInput';
import { PasswordMeter } from '../../components/ui/PasswordMeter';
import { ApiError } from '../../lib/api';
import { Done, errorText, SettingsCard } from './SettingsCard';
import { passwordSchema, type PasswordForm } from './settingsSchemas';

export function PasswordCard() {
  const queryClient = useQueryClient();
  const [saved, setSaved] = useState(false);
  const {
    register,
    handleSubmit,
    watch,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<PasswordForm>({
    resolver: zodResolver(passwordSchema),
    defaultValues: { currentPassword: '', newPassword: '', repeat: '' },
  });

  async function onSubmit(values: PasswordForm) {
    setSaved(false);
    try {
      await changePassword(values.currentPassword, values.newPassword);
      reset();
      setSaved(true);
      // The server signed out the other devices
      queryClient.invalidateQueries({ queryKey: sessionsKey });
    } catch (error) {
      const isWrong = error instanceof ApiError && error.code === 'WRONG_PASSWORD';
      setError(isWrong ? 'currentPassword' : 'root', { message: errorText(error) });
    }
  }

  // The same settings for each of the three inputs
  const input = (name: keyof PasswordForm) => ({
    id: name,
    'aria-invalid': !!errors[name],
    'aria-describedby': errors[name] ? `${name}-error` : undefined,
    ...register(name),
  });

  return (
    <SettingsCard title="Password">
      <form
        onSubmit={handleSubmit(onSubmit)}
        noValidate
        className="flex flex-col items-start gap-[18px] px-5 py-[18px]"
      >
        <FormError message={errors.root?.message} />
        <div className="grid w-full items-start gap-3.5 md:grid-cols-3">
          <Field
            label="Current password"
            htmlFor="currentPassword"
            error={errors.currentPassword?.message}
          >
            <PasswordInput autoComplete="current-password" {...input('currentPassword')} />
          </Field>
          <div>
            <Field label="New password" htmlFor="newPassword" error={errors.newPassword?.message}>
              <PasswordInput
                autoComplete="new-password"
                placeholder="At least 10 characters"
                {...input('newPassword')}
              />
            </Field>
            <PasswordMeter password={watch('newPassword')} />
          </div>
          <Field label="Repeat new password" htmlFor="repeat" error={errors.repeat?.message}>
            <PasswordInput
              autoComplete="new-password"
              placeholder="Type it again"
              {...input('repeat')}
            />
          </Field>
        </div>
        <div className="flex flex-wrap items-center gap-4">
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? 'Saving...' : 'Update password'}
          </Button>
          <Done>{saved && '✓ Password changed. Your other devices were signed out.'}</Done>
        </div>
      </form>
    </SettingsCard>
  );
}
