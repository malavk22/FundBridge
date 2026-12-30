import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Button } from '../../components/ui/Button';
import { Field } from '../../components/ui/Field';
import { FormError } from '../../components/ui/FormError';
import { Input } from '../../components/ui/Input';
import { ApiError, postJson } from '../../lib/api';
import { AuthHeading } from './AuthHeading';
import { sixDigitCodeSchema, type CodeForm } from './authSchemas';

// The sign-up page sends the email here in the router state. Without it we do not know whose code this is.
export default function VerifyEmailPage() {
  const email = (useLocation().state as { email?: string } | null)?.email;
  const navigate = useNavigate();
  const [resendMessage, setResendMessage] = useState('');
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<CodeForm>({ resolver: zodResolver(sixDigitCodeSchema), defaultValues: { code: '' } });

  if (!email) return <Navigate to="/login" replace />;

  async function onSubmit(values: CodeForm) {
    try {
      await postJson('/auth/verify-email', { email, code: values.code });
      navigate('/login', { state: { notice: 'Email verified. You can log in now.' } });
    } catch (error) {
      if (error instanceof ApiError && error.code === 'INVALID_CODE') {
        setError('code', {
          message: 'That code is wrong or has expired. Ask for a new one below.',
        });
      } else {
        setError('root', {
          message: error instanceof ApiError ? error.message : 'Something went wrong. Try again.',
        });
      }
    }
  }

  async function resend() {
    setResendMessage('');
    try {
      await postJson('/auth/resend-otp', { email });
      setResendMessage('A new code is on its way.');
    } catch (error) {
      setResendMessage(
        error instanceof ApiError ? error.message : 'Could not send a new code. Try again.',
      );
    }
  }

  return (
    <>
      <AuthHeading label="Create account · Step 2 of 2" title="Check your email">
        We sent a 6 digit code to <strong className="font-medium text-ink">{email}</strong>.
      </AuthHeading>
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-3.5">
        <Field label="Verification code" htmlFor="code" error={errors.code?.message}>
          <Input
            id="code"
            autoFocus
            autoComplete="one-time-code"
            inputMode="numeric"
            aria-invalid={!!errors.code}
            aria-describedby={errors.code ? 'code-error' : undefined}
            {...register('code')}
          />
        </Field>
        <FormError message={errors.root?.message} />
        <Button type="submit" disabled={isSubmitting} className="w-full py-[13px]">
          {isSubmitting ? 'Checking...' : 'Verify email'}
        </Button>
      </form>
      <p className="mt-5 text-sm">
        No code?{' '}
        <button type="button" onClick={resend} className="underline">
          Send a new one
        </button>
        {resendMessage && (
          <span role="status" className="mt-1.5 block text-muted">
            {resendMessage}
          </span>
        )}
      </p>
      <p className="mt-3 text-sm">
        Wrong email?{' '}
        <Link to="/register" className="underline">
          Start again
        </Link>
      </p>
    </>
  );
}
