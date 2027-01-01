import { forwardRef, type TextareaHTMLAttributes } from 'react';

// Same look as Input, for longer text. forwardRef so react-hook-form's register() works.
export const Textarea = forwardRef<
  HTMLTextAreaElement,
  TextareaHTMLAttributes<HTMLTextAreaElement>
>(function Textarea({ className = '', ...rest }, ref) {
  return (
    <textarea
      ref={ref}
      className={`w-full rounded-md border border-field bg-white px-3 py-[11px] text-sm text-ink placeholder:text-placeholder focus:border-ink focus:outline-none focus:ring-1 focus:ring-ink aria-[invalid=true]:border-danger aria-[invalid=true]:focus:ring-danger ${className}`}
      {...rest}
    />
  );
});
