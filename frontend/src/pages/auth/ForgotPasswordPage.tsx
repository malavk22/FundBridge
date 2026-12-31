import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link } from 'react-router-dom';
import { Button } from '../../components/ui/Button';
import { Field } from '../../components/ui/Field';
import { FormError } from '../../components/ui/FormError';
import { Input } from '../../components/ui/Input';
import { requestPasswordReset } from '../../api/auth';
import { ApiError } from '../../lib/api';
import { AuthHeading } from './AuthHeading';
import { forgotPasswordSchema, type ForgotPasswordForm } from './authSchemas';

export default function ForgotPasswordPage() {
  const [sentTo, setSentTo] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<ForgotPasswordForm>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: '' },
  });

  async function onSubmit(values: ForgotPasswordForm) {
    try {
      await requestPasswordReset(values.email);
      setSentTo(values.email);
    } catch (error) {
      setError('root', {
        message: error instanceof ApiError ? error.message : 'Something went wrong. Try again.',
      });
    }
  }

  // The server answers the same way whether or not the account exists, so this text must not say which.
  if (sentTo) {
    return (
      <>
        <AuthHeading label="Reset password" title="Check your email">
          If an account exists for <strong className="font-medium text-ink">{sentTo}</strong>, we
          sent a link to choose a new password. It works for a short time only.
        </AuthHeading>
        <Link to="/login" className="text-sm underline">
          Back to log in
        </Link>
      </>
    );
  }

  return (
    <>
      <AuthHeading label="Reset password" title="Forgot your password?">
        Enter your email and we will send you a link to choose a new one.
      </AuthHeading>
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-3.5">
        <Field label="Email" htmlFor="email" error={errors.email?.message}>
          <Input
            id="email"
            type="email"
            autoComplete="email"
            aria-invalid={!!errors.email}
            aria-describedby={errors.email ? 'email-error' : undefined}
            {...register('email')}
          />
        </Field>
        <FormError message={errors.root?.message} />
        <Button type="submit" disabled={isSubmitting} className="w-full py-[13px]">
          {isSubmitting ? 'Sending...' : 'Send reset link'}
        </Button>
      </form>
      <p className="mt-5 text-sm">
        <Link to="/login" className="underline">
          Back to log in
        </Link>
      </p>
    </>
  );
}
