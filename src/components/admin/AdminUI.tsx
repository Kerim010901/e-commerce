import type { ReactNode } from 'react';
import { Search, TrendingDown, TrendingUp } from 'lucide-react';
import { cn } from '@/utils/misc';
import { useI18n } from '@/i18n';

export function AdminPageHeader({ title, text, actions }: { title: string; text?: string; actions?: ReactNode }) {
  return (
    <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="font-display text-[38px] font-semibold leading-none text-forest">{title}</h1>
        {text && <p className="mt-2 max-w-2xl text-[14px] text-muted">{text}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function Card({ title, action, children, className, padded = true }: { title?: ReactNode; action?: ReactNode; children: ReactNode; className?: string; padded?: boolean }) {
  return (
    <section className={cn('rounded-[22px] border border-line bg-white', padded && 'p-5 sm:p-6', className)}>
      {(title || action) && (
        <div className={cn('mb-5 flex flex-wrap items-center justify-between gap-3', !padded && 'px-5 pt-5 sm:px-6')}>
          {title && <h2 className="text-[15px] font-bold text-forest">{title}</h2>}
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

export function StatCard({ label, value, change, hint, icon }: { label: string; value: string; change?: number; hint?: string; icon: ReactNode }) {
  const { t } = useI18n();
  return (
    <div className="rounded-[22px] border border-line bg-white p-5">
      <div className="flex items-center justify-between">
        <p className="text-[13px] font-semibold text-muted">{label}</p>
        <span className="flex size-9 items-center justify-center rounded-full bg-sage-100 text-sage-700">{icon}</span>
      </div>
      <p className="mt-3 text-[28px] font-bold tabular-nums leading-none text-forest">{value}</p>
      <p className="mt-2 flex items-center gap-1.5 text-[12.5px] text-muted">
        {change !== undefined && (
          <span className={cn('inline-flex items-center gap-1 font-bold', change >= 0 ? 'text-success' : 'text-danger')}>
            {change >= 0 ? <TrendingUp className="size-3.5" /> : <TrendingDown className="size-3.5" />}
            {change >= 0 ? '+' : ''}{change}%
          </span>
        )}
        {hint ?? (change !== undefined ? t('admin.vsPrevious') : '')}
      </p>
    </div>
  );
}

export function SearchInput({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder: string }) {
  return (
    <div className="relative w-full sm:w-72">
      <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted" />
      <input value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} aria-label={placeholder} className="h-10 w-full rounded-full border border-line bg-white pl-10 pr-4 text-[13.5px] outline-none focus:border-forest" />
    </div>
  );
}

export function FilterSelect({ value, onChange, options, label }: { value: string; onChange: (v: string) => void; options: { value: string; label: string }[]; label: string }) {
  return (
    <select value={value} onChange={(e) => onChange(e.target.value)} aria-label={label} className="h-10 rounded-full border border-line bg-white px-4 text-[13px] font-semibold outline-none focus:border-forest">
      {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
    </select>
  );
}

export interface Column<T> {
  key: string;
  header: ReactNode;
  cell: (row: T) => ReactNode;
  className?: string;
  align?: 'left' | 'right' | 'center';
}

export function DataTable<T>({ columns, rows, rowKey, empty, onRowClick }: { columns: Column<T>[]; rows: T[]; rowKey: (r: T) => string; empty?: string; onRowClick?: (r: T) => void }) {
  const { t } = useI18n();
  return (
    <div className="table-wrap">
      <table className="w-full min-w-[640px] text-left text-[13.5px]">
        <thead>
          <tr className="border-b border-line text-[11.5px] font-bold uppercase tracking-[0.08em] text-muted">
            {columns.map((c) => (
              <th key={c.key} scope="col" className={cn('whitespace-nowrap px-4 py-3 first:pl-5 last:pr-5', c.align === 'right' && 'text-right', c.align === 'center' && 'text-center', c.className)}>{c.header}</th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {rows.length === 0 && (
            <tr><td colSpan={columns.length} className="px-5 py-12 text-center text-muted">{empty ?? t('admin.noResults')}</td></tr>
          )}
          {rows.map((r) => (
            <tr key={rowKey(r)} onClick={onRowClick ? () => onRowClick(r) : undefined} className={cn('transition-colors hover:bg-cream/70', onRowClick && 'cursor-pointer')}>
              {columns.map((c) => (
                <td key={c.key} className={cn('px-4 py-3 align-middle first:pl-5 last:pr-5', c.align === 'right' && 'text-right', c.align === 'center' && 'text-center', c.className)}>{c.cell(r)}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function Pager({ page, pages, onChange }: { page: number; pages: number; onChange: (p: number) => void }) {
  const { t } = useI18n();
  if (pages <= 1) return null;
  return (
    <div className="flex items-center justify-between border-t border-line px-5 py-3 text-[13px]">
      <span className="text-muted">{t('admin.page', { page, pages })}</span>
      <div className="flex gap-2">
        <button type="button" disabled={page <= 1} onClick={() => onChange(page - 1)} className="h-8 rounded-full border border-line px-3 font-semibold disabled:opacity-40">←</button>
        <button type="button" disabled={page >= pages} onClick={() => onChange(page + 1)} className="h-8 rounded-full border border-line px-3 font-semibold disabled:opacity-40">→</button>
      </div>
    </div>
  );
}

export function usePaged<T>(rows: T[], page: number, size = 12) {
  const pages = Math.max(1, Math.ceil(rows.length / size));
  const current = Math.min(page, pages);
  return { pages, page: current, slice: rows.slice((current - 1) * size, current * size) };
}

export function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button type="button" role="switch" aria-checked={checked} aria-label={label} title={label} onClick={() => onChange(!checked)} className={cn('relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors', checked ? 'bg-forest' : 'bg-line')}>
      <span className={cn('inline-block size-5 rounded-full bg-white shadow transition-transform', checked ? 'translate-x-[22px]' : 'translate-x-0.5')} />
    </button>
  );
}
