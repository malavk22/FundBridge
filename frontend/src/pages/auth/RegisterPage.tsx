import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { registerAccount } from '../../api/auth';
import { Button } from '../../components/ui/Button';
import { Checkbox } from '../../components/ui/Checkbox';
import { Field } from '../../components/ui/Field';
import { FormError } from '../../components/ui/FormError';
import { Input } from '../../components/ui/Input';
import { PasswordInput } from '../../components/ui/PasswordInput';
import { PasswordMeter } from '../../components/ui/PasswordMeter';
import { ApiError } from '../../lib/api';
import { AuthHeading } from './AuthHeading';
import { RolePicker } from './RolePicker';
import { registerSchema, type RegisterForm } from './registerSchema';

export default function RegisterPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  // from: the page the person wanted (an invite link), kept through verify-email and login
  const from = (useLocation().state as { from?: string } | null)?.from;
  const {
    register,
    handleSubmit,
    watch,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<RegisterForm>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      accountType: searchParams.get('role') === 'investor' ? 'INVESTOR' : 'FOUNDER',
      fullName: '',
      email: '',
      password: '',
      acceptedTerms: false,
    },
  });

  async function onSubmit(values: RegisterForm) {
    try {
      // values is already cleaned by the schema (email trimmed and lower case)
      await registerAccount(values);
      navigate('/verify-email', { state: { email: values.email, codeSent: true, from } });
    } catch (error) {
      if (error instanceof ApiError && error.code === 'EMAIL_TAKEN') {
        setError('email', {
          message: 'An account with this email already exists. Try logging in.',
        });
      } else if (error instanceof ApiError) {
        setError('root', { message: error.message });
      } else {
        setError('root', { message: 'Something went wrong. Try again.' });
      }
    }
  }

  return (
    <>
      <AuthHeading label="Create account · Step 1 of 2" title="Join FundBridge">
        Already have an account?{' '}
        <Link to="/login" state={{ from }} className="underline">
          Log in
        </Link>
      </AuthHeading>

      <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-3.5">
        <RolePicker selected={watch('accountType')} field={register('accountType')} />
        <Field label="Full name" htmlFor="fullName" error={errors.fullName?.message}>
          <Input
            id="fullName"
            autoComplete="name"
            aria-invalid={!!errors.fullName}
            aria-describedby={errors.fullName ? 'fullName-error' : undefined}
            {...register('fullName')}
          />
        </Field>
        <Field label="Work email" htmlFor="email" error={errors.email?.message}>
          <Input
            id="email"
            type="email"
            autoComplete="email"
            aria-invalid={!!errors.email}
            aria-describedby={errors.email ? 'email-error' : undefined}
            {...register('email')}
          />
        </Field>
        <div>
          <Field label="Password" htmlFor="password" error={errors.password?.message}>
            <PasswordInput
              id="password"
              autoComplete="new-password"
              aria-invalid={!!errors.password}
              aria-describedby={errors.password ? 'password-error' : undefined}
              {...register('password')}
            />
          </Field>
          <PasswordMeter password={watch('password')} />
        </div>
        <div>
          <Checkbox {...register('acceptedTerms')}>
            I agree to the{' '}
            <Link to="/terms" target="_blank" className="underline">
              Terms
            </Link>{' '}
            and{' '}
            <Link to="/privacy" target="_blank" className="underline">
              Privacy policy
            </Link>
            , and understand FundBridge does not handle money or give investment advice.
          </Checkbox>
          {errors.acceptedTerms && (
            <p className="mt-1.5 text-xs text-danger">{errors.acceptedTerms.message}</p>
          )}
        </div>
        <FormError message={errors.root?.message} />
        <Button type="submit" disabled={isSubmitting} className="w-full py-[13px]">
          {isSubmitting ? 'Creating account...' : 'Create account'}
        </Button>
      </form>
    </>
  );
}
