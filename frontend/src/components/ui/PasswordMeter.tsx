import { checkPasswordStrength } from '../../lib/passwordStrength';

// Four bars and a short line under the password field.
export function PasswordMeter({ password }: { password: string }) {
  const strength = checkPasswordStrength(password);
  if (strength.bars === 0) return null;

  return (
    <div aria-live="polite">
      <div className="mt-2 flex gap-1" aria-hidden="true">
        {[1, 2, 3, 4].map((bar) => (
          <span
            key={bar}
            className={`h-1 flex-1 rounded-sm ${
              bar <= strength.bars ? (strength.ok ? 'bg-green' : 'bg-danger') : 'bg-line-soft'
            }`}
          />
        ))}
      </div>
      <p className={`mt-[5px] text-xs ${strength.ok ? 'text-green-ink' : 'text-danger'}`}>
        {strength.label}
      </p>
    </div>
  );
}
