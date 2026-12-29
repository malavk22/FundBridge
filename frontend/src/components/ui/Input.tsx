import { forwardRef, type InputHTMLAttributes } from 'react';

// forwardRef so react-hook-form's register() works. Set aria-invalid to show the error border.
export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(
  function Input({ className = '', ...rest }, ref) {
    return (
      <input
        ref={ref}
        className={`w-full rounded-md border border-field bg-white px-3 py-[11px] text-sm text-ink placeholder:text-placeholder focus:border-ink focus:outline-none focus:ring-1 focus:ring-ink aria-[invalid=true]:border-danger aria-[invalid=true]:focus:ring-danger ${className}`}
        {...rest}
      />
    );
  },
);
