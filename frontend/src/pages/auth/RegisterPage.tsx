import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Button } from '../../components/ui/Button';
import { Checkbox } from '../../components/ui/Checkbox';
import { Field } from '../../components/ui/Field';
import { Input } from '../../components/ui/Input';
import { PasswordInput } from '../../components/ui/PasswordInput';
import { PasswordMeter } from '../../components/ui/PasswordMeter';
import { ApiError, postJson } from '../../lib/api';
import { RolePicker } from './RolePicker';
import { registerSchema, type RegisterForm } from './registerSchema';

export default function RegisterPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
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
      acceptedTerms: false as unknown as true,
    },
  });

  async function onSubmit(values: RegisterForm) {
    try {
      const parsed = registerSchema.parse(values);
      await postJson('/auth/register', parsed);
      navigate('/verify-email', { state: { email: parsed.email, codeSent: true } });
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
      <p className="font-mono text-label uppercase tracking-[0.08em] text-muted">
        Create account · Step 1 of 2
      </p>
      <h1 className="mb-1.5 mt-2.5 text-[44px] font-medium leading-[1.1] tracking-[-0.045em] text-ink">
        Join FundBridge
      </h1>
      <p className="mb-[26px] text-[15px]">
        Already have an account?{' '}
        <Link to="/login" className="underline">
          Log in
        </Link>
      </p>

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
        {errors.root && (
          <p
            role="alert"
            className="rounded-md border border-danger-line bg-danger-wash px-3 py-2.5 text-sm text-danger"
          >
            {errors.root.message}
          </p>
        )}
        <Button type="submit" disabled={isSubmitting} className="w-full py-[13px]">
          {isSubmitting ? 'Creating account...' : 'Create account'}
        </Button>
      </form>
    </>
  );
}
