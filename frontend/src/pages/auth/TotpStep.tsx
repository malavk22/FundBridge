import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Button } from '../../components/ui/Button';
import { Field } from '../../components/ui/Field';
import { FormError } from '../../components/ui/FormError';
import { Input } from '../../components/ui/Input';
import { sixDigits } from '../../lib/digits';
import { ApiError, postJson } from '../../lib/api';
import { backupCodeSchema, sixDigitCodeSchema, type CodeForm } from './authSchemas';

type TotpStepProps = {
  tempToken: string;
  onDone: () => void;
  // The temp token lasts a few minutes. When it expires the person starts again from the password.
  onStartOver: () => void;
};

// Second step of login for accounts with two-factor on: the app code, or one backup code.
export function TotpStep({ tempToken, onDone, onStartOver }: TotpStepProps) {
  const [useBackup, setUseBackup] = useState(false);
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<CodeForm>({
    resolver: zodResolver(useBackup ? backupCodeSchema : sixDigitCodeSchema),
    defaultValues: { code: '' },
  });

  function switchMode() {
    setUseBackup(!useBackup);
    reset();
  }

  async function onSubmit(values: CodeForm) {
    try {
      const body = useBackup
        ? { tempToken, backupCode: values.code }
        : { tempToken, code: values.code };
      await postJson('/auth/login/totp', body);
      onDone();
    } catch (error) {
      if (error instanceof ApiError && error.code === 'INVALID_TOKEN') {
        onStartOver();
      } else if (error instanceof ApiError && error.code === 'INVALID_CODE') {
        setError('code', { message: 'That code is not right. Try again.' });
      } else {
        setError('root', {
          message: error instanceof ApiError ? error.message : 'Something went wrong. Try again.',
        });
      }
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-3.5">
      <Field
        label={useBackup ? 'Backup code' : '6 digit code from your authenticator app'}
        htmlFor="code"
        error={errors.code?.message}
      >
        <Input
          id="code"
          autoFocus
          autoComplete="one-time-code"
          inputMode={useBackup ? 'text' : 'numeric'}
          aria-invalid={!!errors.code}
          aria-describedby={errors.code ? 'code-error' : undefined}
          {...register('code', {
            // Only the app code is digits. Backup codes have letters and dashes.
            // setValueAs cleans the stored value (what is validated and sent); onChange cleans what is shown.
            setValueAs: (value: string) => (useBackup ? value : sixDigits(value)),
            onChange: (event) => {
              if (!useBackup) event.target.value = sixDigits(event.target.value);
            },
          })}
        />
      </Field>
      <FormError message={errors.root?.message} />
      <Button type="submit" disabled={isSubmitting} className="w-full py-[13px]">
        {isSubmitting ? 'Checking...' : 'Log in'}
      </Button>
      <button type="button" onClick={switchMode} className="text-left text-sm underline">
        {useBackup ? 'Use my authenticator app instead' : 'Use a backup code instead'}
      </button>
    </form>
  );
}
