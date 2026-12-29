import { Check } from 'lucide-react';
import { forwardRef, type InputHTMLAttributes, type ReactNode } from 'react';

type CheckboxProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> & { children: ReactNode };

// The real input is hidden but still gets focus and clicks; the square next to it is what you see.
export const Checkbox = forwardRef<HTMLInputElement, CheckboxProps>(function Checkbox(
  { children, ...rest },
  ref,
) {
  return (
    <label className="flex cursor-pointer items-start gap-2 text-sm text-ink">
      <input ref={ref} type="checkbox" className="peer sr-only" {...rest} />
      <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-sm border border-field bg-white text-white peer-checked:border-ink peer-checked:bg-ink peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ink peer-checked:[&>svg]:block">
        <Check size={12} strokeWidth={3} className="hidden" aria-hidden="true" />
      </span>
      <span>{children}</span>
    </label>
  );
});
