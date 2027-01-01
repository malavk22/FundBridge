import { forwardRef, type SelectHTMLAttributes } from 'react';

// A native select that looks like Input. forwardRef so react-hook-form's register() works.
export const Select = forwardRef<HTMLSelectElement, SelectHTMLAttributes<HTMLSelectElement>>(
  function Select({ className = '', children, ...rest }, ref) {
    return (
      <select
        ref={ref}
        className={`w-full rounded-md border border-field bg-white px-3 py-[11px] text-sm text-ink focus:border-ink focus:outline-none focus:ring-1 focus:ring-ink aria-[invalid=true]:border-danger aria-[invalid=true]:focus:ring-danger ${className}`}
        {...rest}
      >
        {children}
      </select>
    );
  },
);
