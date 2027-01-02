import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { disableTotp } from '../../api/settings';
import { Button } from '../../components/ui/Button';
import { Field } from '../../components/ui/Field';
import { FormError } from '../../components/ui/FormError';
import { Input } from '../../components/ui/Input';
import { PasswordInput } from '../../components/ui/PasswordInput';
import { ApiError } from '../../lib/api';
import { sixDigits } from '../../lib/digits';
import { errorText } from './SettingsCard';
import { turnOffSchema, type TurnOffForm } from './settingsSchemas';

type TotpTurnOffProps = { onDisabled: () => void; onCancel: () => void };

export function TotpTurnOff({ onDisabled, onCancel }: TotpTurnOffProps) {
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<TurnOffForm>({
    resolver: zodResolver(turnOffSchema),
    defaultValues: { password: '', code: '' },
  });

  async function onSubmit({ password, code }: TurnOffForm) {
    try {
      await disableTotp(password, code);
      onDisabled();
    } catch (error) {
      const problem = error instanceof ApiError ? error.code : '';
      if (problem === 'WRONG_PASSWORD') {
        setError('password', { message: 'That password is not right' });
      } else if (problem === 'INVALID_CODE') {
        setError('code', { message: 'That code is not right. Try the newest one.' });
      } else {
        setError('root', { message: errorText(error) });
      }
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-4">
      <p className="text-sm">
        To turn off two-factor, enter your password and a code from your app. Your backup codes stop
        working too.
      </p>
      <div className="grid items-start gap-3.5 sm:max-w-[560px] sm:grid-cols-2">
        <Field label="Password" htmlFor="totpPassword" error={errors.password?.message}>
          <PasswordInput
            id="totpPassword"
            autoComplete="current-password"
            aria-invalid={!!errors.password}
            aria-describedby={errors.password ? 'totpPassword-error' : undefined}
            {...register('password')}
          />
        </Field>
        <Field label="6 digit code" htmlFor="totpCode" error={errors.code?.message}>
          <Input
            id="totpCode"
            inputMode="numeric"
            autoComplete="one-time-code"
            aria-invalid={!!errors.code}
            aria-describedby={errors.code ? 'totpCode-error' : undefined}
            {...register('code', {
              setValueAs: sixDigits,
              onChange: (event) => {
                event.target.value = sixDigits(event.target.value);
              },
            })}
          />
        </Field>
      </div>
      <FormError message={errors.root?.message} />
      <div className="flex gap-2">
        <Button type="submit" variant="danger" size="sm" disabled={isSubmitting}>
          {isSubmitting ? 'Turning off...' : 'Turn off two-factor'}
        </Button>
        <Button variant="ghost" size="sm" onClick={onCancel}>
          Cancel
        </Button>
      </div>
    </form>
  );
}
