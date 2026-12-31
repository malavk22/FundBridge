import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { resetPassword } from '../../api/auth';
import { Button } from '../../components/ui/Button';
import { Field } from '../../components/ui/Field';
import { FormError } from '../../components/ui/FormError';
import { PasswordInput } from '../../components/ui/PasswordInput';
import { PasswordMeter } from '../../components/ui/PasswordMeter';
import { useAuth } from '../../auth/AuthContext';
import { ApiError } from '../../lib/api';
import { AuthHeading } from './AuthHeading';
import { resetPasswordSchema, type ResetPasswordForm } from './authSchemas';

export default function ResetPasswordPage() {
  const token = useSearchParams()[0].get('token');
  const navigate = useNavigate();
  const { clearSession } = useAuth();
  const {
    register,
    handleSubmit,
    watch,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<ResetPasswordForm>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { newPassword: '' },
  });

  async function onSubmit(values: ResetPasswordForm) {
    try {
      await resetPassword(token ?? '', values.newPassword);
      // The server ended every session. Without this a logged-in tab would be sent straight back to /app.
      clearSession();
      navigate('/login', { state: { notice: 'Password changed. Log in with your new password.' } });
    } catch (error) {
      if (error instanceof ApiError && error.code === 'INVALID_TOKEN') {
        setError('root', { message: 'This reset link is invalid or has expired.' });
      } else {
        setError('root', {
          message: error instanceof ApiError ? error.message : 'Something went wrong. Try again.',
        });
      }
    }
  }

  if (!token) {
    return (
      <>
        <AuthHeading label="Reset password" title="Link not valid">
          This reset link is missing or incomplete.
        </AuthHeading>
        <Link to="/forgot-password" className="text-sm underline">
          Ask for a new link
        </Link>
      </>
    );
  }

  return (
    <>
      <AuthHeading label="Reset password" title="Choose a new password">
        Use at least 10 characters. You will be logged out on other devices.
      </AuthHeading>
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-3.5">
        <div>
          <Field label="New password" htmlFor="newPassword" error={errors.newPassword?.message}>
            <PasswordInput
              id="newPassword"
              autoComplete="new-password"
              aria-invalid={!!errors.newPassword}
              aria-describedby={errors.newPassword ? 'newPassword-error' : undefined}
              {...register('newPassword')}
            />
          </Field>
          <PasswordMeter password={watch('newPassword')} />
        </div>
        <FormError message={errors.root?.message} />
        {errors.root && (
          <Link to="/forgot-password" className="text-sm underline">
            Ask for a new link
          </Link>
        )}
        <Button type="submit" disabled={isSubmitting} className="w-full py-[13px]">
          {isSubmitting ? 'Saving...' : 'Change password'}
        </Button>
      </form>
    </>
  );
}
