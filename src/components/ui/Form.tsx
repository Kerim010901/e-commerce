import { forwardRef, useId, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react';
import { ChevronDown } from 'lucide-react';
import { cn } from '@/utils/misc';
import { useI18n } from '@/i18n';
import type { FieldError } from '@/utils/validation';

export const controlClass = (invalid?: boolean, className?: string) =>
  cn(
    'w-full rounded-xl border bg-white px-4 text-[15px] text-charcoal placeholder:text-muted/70 transition-colors outline-none',
    'focus:border-forest focus:ring-4 focus:ring-sage-100 disabled:bg-sand disabled:text-muted',
    invalid ? 'border-danger/70' : 'border-line',
    className,
  );

interface FieldProps {
  label?: ReactNode;
  error?: FieldError | null;
  hint?: ReactNode;
  required?: boolean;
  className?: string;
  children: (id: string, describedBy: string | undefined, invalid: boolean) => ReactNode;
}

/** Label + control + hint/error wiring with proper aria attributes. */
export function Field({ label, error, hint, required, className, children }: FieldProps) {
  const id = useId();
  const { tx } = useI18n();
  const msgId = `${id}-msg`;
  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      {label && (
        <label htmlFor={id} className="text-[13px] font-semibold text-charcoal">
          {label}
          {required && <span className="ml-0.5 text-orange-700">*</span>}
        </label>
      )}
      {children(id, error || hint ? msgId : undefined, !!error)}
      {error ? (
        <p id={msgId} className="text-[12.5px] font-medium text-danger" role="alert">
          {tx(error.key, error.params)}
        </p>
      ) : hint ? (
        <p id={msgId} className="text-[12.5px] text-muted">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: ReactNode;
  error?: FieldError | null;
  hint?: ReactNode;
  wrapperClassName?: string;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { label, error, hint, required, wrapperClassName, className, ...rest },
  ref,
) {
  return (
    <Field label={label} error={error} hint={hint} required={required} className={wrapperClassName}>
      {(id, describedBy, invalid) => (
        <input
          ref={ref}
          id={id}
          aria-invalid={invalid || undefined}
          aria-describedby={describedBy}
          required={required}
          className={controlClass(invalid, cn('h-12', className))}
          {...rest}
        />
      )}
    </Field>
  );
});

interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: ReactNode;
  error?: FieldError | null;
  hint?: ReactNode;
  wrapperClassName?: string;
}

export function Textarea({ label, error, hint, required, wrapperClassName, className, rows = 4, ...rest }: TextareaProps) {
  return (
    <Field label={label} error={error} hint={hint} required={required} className={wrapperClassName}>
      {(id, describedBy, invalid) => (
        <textarea
          id={id}
          rows={rows}
          aria-invalid={invalid || undefined}
          aria-describedby={describedBy}
          required={required}
          className={controlClass(invalid, cn('resize-y py-3 leading-relaxed', className))}
          {...rest}
        />
      )}
    </Field>
  );
}

interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label?: ReactNode;
  error?: FieldError | null;
  hint?: ReactNode;
  wrapperClassName?: string;
  options: { value: string; label: string; disabled?: boolean }[];
}

export function Select({ label, error, hint, required, wrapperClassName, className, options, ...rest }: SelectProps) {
  return (
    <Field label={label} error={error} hint={hint} required={required} className={wrapperClassName}>
      {(id, describedBy, invalid) => (
        <div className="relative">
          <select
            id={id}
            aria-invalid={invalid || undefined}
            aria-describedby={describedBy}
            required={required}
            className={controlClass(invalid, cn('h-12 appearance-none pr-10', className))}
            {...rest}
          >
            {options.map((o) => (
              <option key={o.value} value={o.value} disabled={o.disabled}>
                {o.label}
              </option>
            ))}
          </select>
          <ChevronDown className="pointer-events-none absolute right-3.5 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden />
        </div>
      )}
    </Field>
  );
}

interface CheckboxProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
  label: ReactNode;
  description?: ReactNode;
}

export function Checkbox({ label, description, className, ...rest }: CheckboxProps) {
  return (
    <label className={cn('group flex cursor-pointer items-start gap-3 text-sm', className)}>
      <input type="checkbox" className="mt-0.5 size-[18px] shrink-0 cursor-pointer rounded accent-forest" {...rest} />
      <span className="leading-snug">
        <span className="text-charcoal">{label}</span>
        {description && <span className="mt-0.5 block text-[12.5px] text-muted">{description}</span>}
      </span>
    </label>
  );
}

interface ChoiceCardProps {
  name: string;
  value: string;
  checked: boolean;
  onChange: (value: string) => void;
  title: ReactNode;
  description?: ReactNode;
  icon?: ReactNode;
  disabled?: boolean;
  aside?: ReactNode;
}

/** Large radio option used for delivery, payment and substitution choices. */
export function ChoiceCard({ name, value, checked, onChange, title, description, icon, disabled, aside }: ChoiceCardProps) {
  return (
    <label
      className={cn(
        'relative flex cursor-pointer items-start gap-3.5 rounded-2xl border bg-white p-4 transition-colors',
        checked ? 'border-forest ring-1 ring-forest' : 'border-line hover:border-sage',
        disabled && 'cursor-not-allowed opacity-50',
      )}
    >
      <input type="radio" name={name} value={value} checked={checked} disabled={disabled} onChange={() => onChange(value)} className="sr-only" />
      <span className={cn('mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full border-2', checked ? 'border-forest' : 'border-line')}>
        {checked && <span className="size-2.5 rounded-full bg-forest" />}
      </span>
      {icon && <span className="mt-0.5 text-sage-700">{icon}</span>}
      <span className="flex-1">
        <span className="block text-[14.5px] font-semibold text-charcoal">{title}</span>
        {description && <span className="mt-0.5 block text-[13px] leading-snug text-muted">{description}</span>}
      </span>
      {aside}
    </label>
  );
}
