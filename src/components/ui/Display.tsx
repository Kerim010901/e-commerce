import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight, Minus, Plus, Star } from 'lucide-react';
import { cn } from '@/utils/misc';
import { useI18n } from '@/i18n';

export function Badge({ children, tone = 'sage', className }: { children: ReactNode; tone?: 'sage' | 'orange' | 'forest' | 'cream' | 'danger' | 'muted' | 'success'; className?: string }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-[3px] text-[11px] font-bold tracking-[0.04em]',
        tone === 'sage' && 'bg-sage-100 text-sage-700',
        tone === 'orange' && 'bg-orange text-forest-950',
        tone === 'forest' && 'bg-forest text-cream',
        tone === 'cream' && 'bg-cream/95 text-forest',
        tone === 'danger' && 'bg-danger/10 text-danger',
        tone === 'muted' && 'bg-sand text-muted',
        tone === 'success' && 'bg-success/10 text-success',
        className,
      )}
    >
      {children}
    </span>
  );
}

export function Stars({ value, size = 14, className }: { value: number; size?: number; className?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-0.5', className)} aria-label={`${value.toFixed(1)} / 5`}>
      {[1, 2, 3, 4, 5].map((i) => {
        const fill = Math.max(0, Math.min(1, value - i + 1));
        return (
          <span key={i} className="relative inline-block" style={{ width: size, height: size }}>
            <Star className="absolute inset-0 text-line" style={{ width: size, height: size }} fill="currentColor" strokeWidth={0} aria-hidden />
            <span className="absolute inset-0 overflow-hidden" style={{ width: `${fill * 100}%` }}>
              <Star className="text-orange" style={{ width: size, height: size }} fill="currentColor" strokeWidth={0} aria-hidden />
            </span>
          </span>
        );
      })}
    </span>
  );
}

interface StepperProps {
  value: number;
  onChange: (v: number) => void;
  max: number;
  min?: number;
  size?: 'sm' | 'md';
  tone?: 'light' | 'forest';
  label: string;
}

export function QuantityStepper({ value, onChange, max, min = 0, size = 'md', tone = 'light', label }: StepperProps) {
  const { t } = useI18n();
  const h = size === 'sm' ? 'h-10' : 'h-12';
  const btn = size === 'sm' ? 'size-10' : 'size-12';
  return (
    <div
      className={cn(
        'inline-flex items-center rounded-full',
        h,
        tone === 'forest' ? 'bg-forest text-cream' : 'border border-line bg-white text-forest',
      )}
      role="group"
      aria-label={label}
    >
      <button type="button" className={cn(btn, 'flex items-center justify-center rounded-full transition hover:opacity-70 disabled:opacity-30')} onClick={() => onChange(value - 1)} disabled={value <= min} aria-label={t('cart.decrease')}>
        <Minus className="size-4" />
      </button>
      <span className="min-w-7 text-center text-sm font-bold tabular-nums" aria-live="polite">
        {value}
      </span>
      <button type="button" className={cn(btn, 'flex items-center justify-center rounded-full transition hover:opacity-70 disabled:opacity-30')} onClick={() => onChange(value + 1)} disabled={value >= max} aria-label={t('cart.increase')}>
        <Plus className="size-4" />
      </button>
    </div>
  );
}

export function Price({ price, original, size = 'md', tone = 'dark', className }: { price: number; original?: number; size?: 'sm' | 'md' | 'lg' | 'xl'; tone?: 'dark' | 'light'; className?: string }) {
  const { money } = useI18n();
  const onSale = original !== undefined && original > price;
  return (
    <span className={cn('inline-flex flex-wrap items-baseline gap-x-2', className)}>
      <span
        className={cn(
          'font-bold tabular-nums',
          size === 'sm' && 'text-sm',
          size === 'md' && 'text-[16px]',
          size === 'lg' && 'text-2xl',
          size === 'xl' && 'text-[32px] leading-none',
          onSale ? (tone === 'light' ? 'text-orange' : 'text-orange-700') : tone === 'light' ? 'text-cream' : 'text-forest',
        )}
      >
        {money(price)}
      </span>
      {onSale && <s className={cn('text-[12.5px] tabular-nums', tone === 'light' ? 'text-cream/55' : 'text-muted')}>{money(original)}</s>}
    </span>
  );
}

export function EmptyState({ icon, title, text, action, className }: { icon: ReactNode; title: string; text?: string; action?: ReactNode; className?: string }) {
  return (
    <div className={cn('flex flex-col items-center rounded-[28px] border border-dashed border-line bg-white/60 px-6 py-14 text-center', className)}>
      <span className="mb-5 flex size-16 items-center justify-center rounded-full bg-sage-100 text-sage-700">{icon}</span>
      <h2 className="font-display text-[28px] font-semibold text-forest">{title}</h2>
      {text && <p className="mt-2 max-w-md text-[15px] leading-relaxed text-muted">{text}</p>}
      {action && <div className="mt-6 flex flex-wrap justify-center gap-3">{action}</div>}
    </div>
  );
}

export function Breadcrumbs({ items }: { items: { label: string; to?: string }[] }) {
  const { t } = useI18n();
  return (
    <nav aria-label={t('common.breadcrumbs')} className="text-[13px] text-muted">
      <ol className="flex flex-wrap items-center gap-1.5">
        <li>
          <Link to="/" className="hover:text-forest">
            {t('nav.home')}
          </Link>
        </li>
        {items.map((item, i) => (
          <li key={i} className="flex items-center gap-1.5">
            <ChevronRight className="size-3.5 opacity-60" aria-hidden />
            {item.to ? (
              <Link to={item.to} className="hover:text-forest">
                {item.label}
              </Link>
            ) : (
              <span className="text-charcoal" aria-current="page">
                {item.label}
              </span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}

export function SectionHeading({ eyebrow, title, text, action, align = 'left', tone = 'dark', className }: {
  eyebrow?: string;
  title: ReactNode;
  text?: ReactNode;
  action?: ReactNode;
  align?: 'left' | 'center';
  tone?: 'dark' | 'light';
  className?: string;
}) {
  return (
    <div className={cn('flex flex-col gap-5 md:flex-row md:items-end md:justify-between', align === 'center' && 'items-center text-center md:flex-col md:items-center', className)}>
      <div className={cn('max-w-2xl', align === 'center' && 'mx-auto')}>
        {eyebrow && <p className={cn('eyebrow mb-3', tone === 'light' ? 'text-sage-200' : 'text-sage-700')}>{eyebrow}</p>}
        <h2 className={cn('font-display text-[38px] font-semibold leading-[1.02] sm:text-5xl', tone === 'light' ? 'text-cream' : 'text-forest')}>{title}</h2>
        {text && <p className={cn('mt-4 text-[15.5px] leading-relaxed', tone === 'light' ? 'text-cream/75' : 'text-muted')}>{text}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

/** Title band at the top of inner storefront pages. */
export function PageHeader({ title, eyebrow, text, crumbs, children }: { title: ReactNode; eyebrow?: string; text?: ReactNode; crumbs?: { label: string; to?: string }[]; children?: ReactNode }) {
  return (
    <header className="border-b border-line bg-sand/50">
      <div className="container-page pb-10 pt-8 sm:pb-12">
        {crumbs && <Breadcrumbs items={crumbs} />}
        <div className="mt-6 flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <div className="max-w-3xl">
            {eyebrow && <p className="eyebrow mb-3 text-sage-700">{eyebrow}</p>}
            <h1 className="font-display text-[44px] font-semibold leading-[0.98] text-forest sm:text-6xl">{title}</h1>
            {text && <p className="mt-4 max-w-2xl text-[15.5px] leading-relaxed text-muted">{text}</p>}
          </div>
          {children}
        </div>
      </div>
    </header>
  );
}

export function Segmented<T extends string>({ value, onChange, options, className, size = 'md' }: { value: T; onChange: (v: T) => void; options: { value: T; label: ReactNode }[]; className?: string; size?: 'sm' | 'md' }) {
  return (
    <div className={cn('no-scrollbar flex gap-1.5 overflow-x-auto', className)} role="tablist">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="tab"
          aria-selected={value === o.value}
          onClick={() => onChange(o.value)}
          className={cn(
            'shrink-0 whitespace-nowrap rounded-full border font-semibold transition-colors',
            size === 'sm' ? 'h-8 px-3.5 text-[12.5px]' : 'h-10 px-5 text-[13.5px]',
            value === o.value ? 'border-forest bg-forest text-cream' : 'border-line bg-white text-charcoal hover:border-forest/40',
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn('animate-pulse rounded-2xl bg-sand', className)} />;
}
