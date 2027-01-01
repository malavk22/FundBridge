import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Button } from '../../components/ui/Button';
import { Field } from '../../components/ui/Field';
import { FormError } from '../../components/ui/FormError';
import { Input } from '../../components/ui/Input';
import { PasswordInput } from '../../components/ui/PasswordInput';
import { useAuth } from '../../auth/AuthContext';
import { ApiError } from '../../lib/api';
import { AuthHeading } from './AuthHeading';
import { loginSchema, type LoginForm } from './authSchemas';
import { TotpStep } from './TotpStep';

export default function LoginPage() {
  const navigate = useNavigate();
  const { login } = useAuth();
  // notice: set by the verify-email and reset-password pages, to say what just happened.
  // from: set by RequireAuth, the page the person wanted before being sent here.
  const state = useLocation().state as { notice?: string; from?: string } | null;
  const notice = state?.notice;
  const [tempToken, setTempToken] = useState<string | null>(null);
  const [unverifiedEmail, setUnverifiedEmail] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<LoginForm>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  function goToApp() {
    navigate(state?.from ?? '/app', { replace: true });
  }

  async function onSubmit(values: LoginForm) {
    setUnverifiedEmail(null);
    try {
      const result = await login(values.email, values.password);
      if (result.needsTotp) setTempToken(result.tempToken);
      else goToApp();
    } catch (error) {
      if (error instanceof ApiError && error.code === 'EMAIL_NOT_VERIFIED') {
        setUnverifiedEmail(values.email);
      } else {
        setError('root', {
          message: error instanceof ApiError ? error.message : 'Something went wrong. Try again.',
        });
      }
    }
  }

  if (tempToken) {
    return (
      <>
        <AuthHeading label="Log in · Step 2 of 2" title="Two-factor code">
          Open your authenticator app and enter the code for FundBridge.
        </AuthHeading>
        <TotpStep tempToken={tempToken} onDone={goToApp} onStartOver={() => setTempToken(null)} />
      </>
    );
  }

  return (
    <>
      <AuthHeading label="Log in" title="Welcome back">
        New here?{' '}
        <Link to="/register" state={{ from: state?.from }} className="underline">
          Create an account
        </Link>
      </AuthHeading>
      {notice && (
        <p
          role="status"
          className="mb-3.5 rounded-md bg-green-tint px-3 py-2.5 text-sm text-green-ink"
        >
          {notice}
        </p>
      )}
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
        <Field label="Password" htmlFor="password" error={errors.password?.message}>
          <PasswordInput
            id="password"
            autoComplete="current-password"
            aria-invalid={!!errors.password}
            aria-describedby={errors.password ? 'password-error' : undefined}
            {...register('password')}
          />
        </Field>
        <Link to="/forgot-password" className="text-sm underline">
          Forgot your password?
        </Link>
        <FormError message={errors.root?.message} />
        {unverifiedEmail && (
          <p
            role="alert"
            className="rounded-md border border-danger-line bg-danger-wash px-3 py-2.5 text-sm text-danger"
          >
            Your email is not verified yet.{' '}
            <Link
              to="/verify-email"
              state={{ email: unverifiedEmail, from: state?.from }}
              className="underline"
            >
              Enter your code
            </Link>
          </p>
        )}
        <Button type="submit" disabled={isSubmitting} className="w-full py-[13px]">
          {isSubmitting ? 'Logging in...' : 'Log in'}
        </Button>
      </form>
    </>
  );
}
