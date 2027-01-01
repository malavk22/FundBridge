import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { resendVerificationCode, verifyEmail } from '../../api/auth';
import { Button } from '../../components/ui/Button';
import { Field } from '../../components/ui/Field';
import { FormError } from '../../components/ui/FormError';
import { Input } from '../../components/ui/Input';
import { sixDigits } from '../../lib/digits';
import { ApiError } from '../../lib/api';
import { AuthHeading } from './AuthHeading';
import { sixDigitCodeSchema, type CodeForm } from './authSchemas';

const RESEND_WAIT_SECONDS = 60;

// The sign-up page sends the email here in the router state. Without it we do not know whose code this is.
// codeSent is true when the sign-up page has just sent a code, so the wait for a new one starts at once.
export default function VerifyEmailPage() {
  const state = useLocation().state as {
    email?: string;
    codeSent?: boolean;
    from?: string;
  } | null;
  const email = state?.email;
  const navigate = useNavigate();
  const [resendMessage, setResendMessage] = useState('');
  const [secondsLeft, setSecondsLeft] = useState(state?.codeSent ? RESEND_WAIT_SECONDS : 0);

  // Count down once a second while there is time left
  useEffect(() => {
    if (secondsLeft <= 0) return;
    const timer = setTimeout(() => setSecondsLeft(secondsLeft - 1), 1000);
    return () => clearTimeout(timer);
  }, [secondsLeft]);
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<CodeForm>({ resolver: zodResolver(sixDigitCodeSchema), defaultValues: { code: '' } });

  if (!email) return <Navigate to="/login" replace />;
  const address = email; // a const keeps the type "string" inside the functions below

  async function onSubmit(values: CodeForm) {
    try {
      await verifyEmail(address, values.code);
      navigate('/login', {
        state: { notice: 'Email verified. You can log in now.', from: state?.from },
      });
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
      await resendVerificationCode(address);
      setResendMessage('A new code is on its way.');
      setSecondsLeft(RESEND_WAIT_SECONDS);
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
            {...register('code', {
              // A pasted code with spaces or text around it still works.
              // setValueAs cleans the stored value (what is validated and sent); onChange cleans what is shown.
              setValueAs: sixDigits,
              onChange: (event) => {
                event.target.value = sixDigits(event.target.value);
              },
            })}
          />
        </Field>
        <FormError message={errors.root?.message} />
        <Button type="submit" disabled={isSubmitting} className="w-full py-[13px]">
          {isSubmitting ? 'Checking...' : 'Verify email'}
        </Button>
      </form>
      <p className="mt-5 text-sm">
        No code?{' '}
        <button
          type="button"
          onClick={resend}
          disabled={secondsLeft > 0}
          className="underline disabled:cursor-not-allowed disabled:text-muted disabled:no-underline"
        >
          {secondsLeft > 0 ? `Send a new one in ${secondsLeft}s` : 'Send a new one'}
        </button>
        {resendMessage && (
          <span role="status" className="mt-1.5 block text-muted">
            {resendMessage}
          </span>
        )}
      </p>
      <p className="mt-3 text-sm">
        Wrong email?{' '}
        <Link to="/register" state={{ from: state?.from }} className="underline">
          Start again
        </Link>
      </p>
    </>
  );
}
