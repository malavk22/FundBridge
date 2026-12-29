import type { ButtonHTMLAttributes } from 'react';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';
export type ButtonSize = 'md' | 'sm';

const base =
  'inline-flex items-center justify-center whitespace-nowrap rounded-md border font-medium transition-colors disabled:cursor-not-allowed disabled:border-line-soft disabled:bg-line-soft disabled:text-placeholder';

const variants: Record<ButtonVariant, string> = {
  primary: 'border-ink bg-ink text-white hover:bg-dark-line',
  secondary: 'border-ink bg-white text-ink hover:bg-line-soft',
  ghost: 'border-field bg-white text-ink hover:bg-line-soft',
  danger: 'border-danger bg-white text-danger hover:bg-danger-tint',
};

const sizes: Record<ButtonSize, string> = {
  md: 'px-[18px] py-[11px] text-sm',
  sm: 'px-3.5 py-2 text-[13px]',
};

// Also used for links that look like buttons: <Link className={buttonClass('secondary')}>
export function buttonClass(variant: ButtonVariant = 'primary', size: ButtonSize = 'md') {
  return `${base} ${variants[variant]} ${sizes[size]}`;
}

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
};

export function Button({
  variant = 'primary',
  size = 'md',
  type = 'button',
  className = '',
  ...rest
}: ButtonProps) {
  return <button type={type} className={`${buttonClass(variant, size)} ${className}`} {...rest} />;
}
