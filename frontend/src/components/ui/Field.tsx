import type { ReactNode } from 'react';

// A label above a form control, and the error message below it.
// The error has the id "<htmlFor>-error" so the control can point to it with aria-describedby.
type FieldProps = { label: string; htmlFor: string; error?: string; children: ReactNode };

export function Field({ label, htmlFor, error, children }: FieldProps) {
  return (
    <div>
      <label htmlFor={htmlFor} className="mb-1.5 block text-[13px] font-medium text-ink">
        {label}
      </label>
      {children}
      {error && (
        <p id={`${htmlFor}-error`} className="mt-1.5 text-xs text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
