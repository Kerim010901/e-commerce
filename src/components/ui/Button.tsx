import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { Link, type LinkProps } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { cn } from '@/utils/misc';

export type ButtonVariant = 'primary' | 'accent' | 'outline' | 'ghost' | 'light' | 'outlineLight' | 'danger' | 'soft';
export type ButtonSize = 'sm' | 'md' | 'lg';

const variants: Record<ButtonVariant, string> = {
  primary: 'bg-forest text-cream hover:bg-forest-800 active:bg-forest-950',
  accent: 'bg-orange text-forest-950 hover:bg-[#cf8b4c] active:bg-[#c27f40]',
  outline: 'border border-forest/20 bg-transparent text-forest hover:border-forest hover:bg-white',
  ghost: 'bg-transparent text-forest hover:bg-sand',
  light: 'bg-cream text-forest hover:bg-white',
  outlineLight: 'border border-cream/40 bg-transparent text-cream hover:border-cream hover:bg-cream/10',
  danger: 'bg-danger text-white hover:bg-[#9b4532]',
  soft: 'bg-sage-100 text-forest hover:bg-sage-200',
};

const sizes: Record<ButtonSize, string> = {
  sm: 'h-9 gap-1.5 px-4 text-[13px]',
  md: 'h-11 gap-2 px-6 text-sm',
  lg: 'h-[52px] gap-2.5 px-8 text-[15px]',
};

export function buttonClass(variant: ButtonVariant = 'primary', size: ButtonSize = 'md', className?: string) {
  return cn(
    'inline-flex select-none items-center justify-center whitespace-nowrap rounded-full font-semibold tracking-[0.01em] transition-colors duration-200 disabled:pointer-events-none disabled:opacity-45',
    variants[variant],
    sizes[size],
    className,
  );
}

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  icon?: ReactNode;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = 'primary', size = 'md', loading, icon, className, children, type = 'button', disabled, ...rest },
  ref,
) {
  return (
    <button ref={ref} type={type} disabled={disabled || loading} className={buttonClass(variant, size, className)} {...rest}>
      {loading ? <Loader2 className="size-4 animate-spin" aria-hidden /> : icon}
      {children}
    </button>
  );
});

interface ButtonLinkProps extends LinkProps {
  variant?: ButtonVariant;
  size?: ButtonSize;
  icon?: ReactNode;
}

export function ButtonLink({ variant = 'primary', size = 'md', icon, className, children, ...rest }: ButtonLinkProps) {
  return (
    <Link className={buttonClass(variant, size, className)} {...rest}>
      {icon}
      {children}
    </Link>
  );
}

interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  label: string;
  tone?: 'plain' | 'filled' | 'outline';
}

export const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(function IconButton(
  { label, tone = 'plain', className, children, type = 'button', ...rest },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      aria-label={label}
      title={label}
      className={cn(
        'inline-flex size-10 shrink-0 items-center justify-center rounded-full transition-colors disabled:opacity-40',
        tone === 'plain' && 'text-forest hover:bg-sand',
        tone === 'filled' && 'bg-white text-forest shadow-soft hover:bg-cream',
        tone === 'outline' && 'border border-line bg-white text-forest hover:border-forest',
        className,
      )}
      {...rest}
    >
      {children}
    </button>
  );
});
