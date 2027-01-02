import { zodResolver } from '@hookform/resolvers/zod';
import { QRCodeSVG } from 'qrcode.react';
import { useForm } from 'react-hook-form';
import { enableTotp } from '../../api/settings';
import { Button } from '../../components/ui/Button';
import { Field } from '../../components/ui/Field';
import { FormError } from '../../components/ui/FormError';
import { Input } from '../../components/ui/Input';
import { ApiError } from '../../lib/api';
import { sixDigits } from '../../lib/digits';
import { sixDigitCodeSchema, type CodeForm } from '../auth/authSchemas';
import { errorText } from './SettingsCard';

type TotpSetupProps = {
  // "otpauth://totp/FundBridge:me@x.in?secret=ABCD...", made by the server
  otpauthUrl: string;
  onEnabled: (backupCodes: string[]) => void;
  onCancel: () => void;
};

export function TotpSetup({ otpauthUrl, onEnabled, onCancel }: TotpSetupProps) {
  const key = new URL(otpauthUrl).searchParams.get('secret') ?? '';
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<CodeForm>({ resolver: zodResolver(sixDigitCodeSchema), defaultValues: { code: '' } });

  async function onSubmit({ code }: CodeForm) {
    try {
      onEnabled((await enableTotp(code)).backupCodes);
    } catch (error) {
      if (error instanceof ApiError && error.code === 'INVALID_CODE') {
        setError('code', { message: 'That code is not right. Try the newest one.' });
      } else {
        setError('root', { message: errorText(error) });
      }
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-4">
      <div className="text-sm">
        <p>1. Scan this with your authenticator app.</p>
        {/* Drawn here in the browser, so the secret is not sent to any other service */}
        <div className="mt-3 w-fit rounded-md border border-line bg-white p-3">
          <QRCodeSVG value={otpauthUrl} size={176} title="QR code for your authenticator app" />
        </div>
        <p className="mt-4">
          Cannot scan it? Add an account in the app with the name FundBridge and this setup key
          (time based):
        </p>
        {/* Groups of four are easier to type. Selecting the text copies it without the gaps. */}
        <p
          data-testid="totp-key"
          className="mt-3 w-fit select-all break-all rounded-md border border-line bg-canvas px-3.5 py-2.5 font-mono text-[15px] text-ink"
        >
          {key.match(/.{1,4}/g)?.map((part, index) => (
            <span key={index} className="mr-2 inline-block">
              {part}
            </span>
          ))}
        </p>
        <p className="mt-3">
          On this phone?{' '}
          <a href={otpauthUrl} className="text-ink underline">
            Open it in the app
          </a>
        </p>
      </div>
      <div className="max-w-[280px]">
        <Field label="2. The 6 digit code it shows" htmlFor="code" error={errors.code?.message}>
          <Input
            id="code"
            inputMode="numeric"
            autoComplete="one-time-code"
            aria-invalid={!!errors.code}
            aria-describedby={errors.code ? 'code-error' : undefined}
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
        <Button type="submit" size="sm" disabled={isSubmitting}>
          {isSubmitting ? 'Checking...' : 'Turn on two-factor'}
        </Button>
        <Button variant="ghost" size="sm" onClick={onCancel}>
          Cancel
        </Button>
      </div>
    </form>
  );
}
