import { useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowRight, Bell, Check, ChevronDown, Globe, LayoutDashboard, LayoutGrid, ListChecks, LogOut, Package, Search, Sparkles, User, X } from 'lucide-react';
import { LANGS, useI18n } from '@/i18n';
import { useAuth } from '@/context/AuthContext';
import { useData } from '@/context/DataContext';
import { useToast } from '@/context/ToastContext';
import { useCatalog } from '@/hooks/useCatalog';
import { useClickOutside, useDebounced } from '@/hooks';
import { finalPrice, queryProducts } from '@/features/catalog';
import { currentSeason, seasonalCollections } from '@/data/recipes';
import { cn } from '@/utils/misc';
import type { Lang } from '@/types';

/* ───────────────────────── Search with live suggestions ───────────────────────── */

export function SearchBox({ autoFocus, onDone, className }: { autoFocus?: boolean; onDone?: () => void; className?: string }) {
  const { t, l, money, unit } = useI18n();
  const navigate = useNavigate();
  const location = useLocation();
  const [params] = useSearchParams();
  const { active, brands, categories } = useCatalog();
  const [q, setQ] = useState(() => (location.pathname === '/shop' ? params.get('q') ?? '' : ''));
  const [open, setOpen] = useState(false);
  const [highlight, setHighlight] = useState(-1);
  const box = useRef<HTMLDivElement>(null);
  const debounced = useDebounced(q, 120);
  useClickOutside(box, () => setOpen(false), open);

  const results = useMemo(
    () => (debounced.trim().length >= 2 ? queryProducts(active, { q: debounced }, { brands, categories }) : []),
    [debounced, active, brands, categories],
  );
  const popular = useMemo(() => [...active].sort((a, b) => b.soldCount - a.soldCount).slice(0, 5), [active]);

  const go = (path: string) => {
    setOpen(false);
    setHighlight(-1);
    onDone?.();
    navigate(path);
  };
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (highlight >= 0 && results[highlight]) return go(`/product/${results[highlight].slug}`);
    if (q.trim()) go(`/shop?q=${encodeURIComponent(q.trim())}`);
  };

  return (
    <div ref={box} className={cn('relative', className)}>
      <form onSubmit={submit} role="search">
        <label htmlFor="site-search" className="sr-only">
          {t('search.label')}
        </label>
        <Search className="pointer-events-none absolute left-4 top-1/2 size-[18px] -translate-y-1/2 text-muted" aria-hidden />
        <input
          id="site-search"
          type="search"
          autoComplete="off"
          autoFocus={autoFocus}
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setOpen(true);
            setHighlight(-1);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={(e) => {
            if (e.key === 'ArrowDown') {
              e.preventDefault();
              setHighlight((h) => Math.min(h + 1, Math.min(results.length, 6) - 1));
            } else if (e.key === 'ArrowUp') {
              e.preventDefault();
              setHighlight((h) => Math.max(h - 1, -1));
            }
          }}
          placeholder={t('search.placeholder')}
          className="h-12 w-full rounded-full border border-line bg-white pl-11 pr-24 text-[14.5px] outline-none transition placeholder:text-muted/80 focus:border-forest focus:ring-4 focus:ring-sage-100 [&::-webkit-search-cancel-button]:hidden"
          role="combobox"
          aria-expanded={open}
          aria-controls="search-results"
          aria-autocomplete="list"
        />
        {q && (
          <button type="button" onClick={() => setQ('')} className="absolute right-[76px] top-1/2 -translate-y-1/2 rounded-full p-1.5 text-muted hover:text-forest" aria-label={t('search.clear')}>
            <X className="size-4" />
          </button>
        )}
        <button type="submit" className="absolute right-1.5 top-1/2 h-9 -translate-y-1/2 rounded-full bg-forest px-4 text-[13px] font-semibold text-cream hover:bg-forest-800">
          {t('search.submit')}
        </button>
      </form>

      {open && (
        <div id="search-results" className="animate-pop absolute left-0 right-0 top-[calc(100%+8px)] z-50 overflow-hidden rounded-3xl border border-line bg-white shadow-lift">
          {q.trim().length < 2 ? (
            <div className="p-5">
              <p className="eyebrow mb-3 text-muted">{t('search.popular')}</p>
              <div className="flex flex-wrap gap-2">
                {popular.map((p) => (
                  <button key={p.id} type="button" onClick={() => go(`/product/${p.slug}`)} className="rounded-full border border-line px-3.5 py-1.5 text-[13px] hover:border-forest">
                    {l(p.name)}
                  </button>
                ))}
              </div>
            </div>
          ) : results.length === 0 ? (
            <p className="p-5 text-sm text-muted">{t('search.noResults', { query: q.trim() })}</p>
          ) : (
            <>
              <ul role="listbox" className="max-h-[60vh] overflow-y-auto py-2">
                {results.slice(0, 6).map((p, i) => (
                  <li key={p.id} role="option" aria-selected={highlight === i}>
                    <button
                      type="button"
                      onClick={() => go(`/product/${p.slug}`)}
                      onMouseEnter={() => setHighlight(i)}
                      className={cn('flex w-full items-center gap-3.5 px-4 py-2.5 text-left', highlight === i ? 'bg-sand' : 'hover:bg-sand/60')}
                    >
                      <img src={p.images[0]} alt="" className="size-12 shrink-0 rounded-xl object-cover" loading="lazy" />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[14px] font-semibold">{l(p.name)}</span>
                        <span className="text-[12.5px] text-muted">{unit(p.unit, p.unitSize)}</span>
                      </span>
                      <span className="text-[14px] font-bold text-forest">{money(finalPrice(p))}</span>
                    </button>
                  </li>
                ))}
              </ul>
              <button type="button" onClick={() => go(`/shop?q=${encodeURIComponent(q.trim())}`)} className="flex w-full items-center justify-between border-t border-line px-5 py-3.5 text-[13.5px] font-semibold text-forest hover:bg-sand/60">
                {t('search.seeAll', { count: results.length })}
                <ArrowRight className="size-4" />
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
}

/* ───────────────────────── Language switcher ───────────────────────── */

export function LanguageSwitcher({ tone = 'dark', align = 'right' }: { tone?: 'dark' | 'light'; align?: 'left' | 'right' }) {
  const { lang, setLang, t } = useI18n();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useClickOutside(ref, () => setOpen(false), open);
  const current = LANGS.find((x) => x.code === lang)!;
  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={t('common.language')}
        className={cn(
          'inline-flex h-10 items-center gap-1.5 rounded-full px-3 text-[13px] font-bold transition-colors',
          tone === 'dark' ? 'text-forest hover:bg-sand' : 'text-cream hover:bg-cream/10',
        )}
      >
        <Globe className="size-[17px]" aria-hidden />
        {current.short}
        <ChevronDown className={cn('size-3.5 transition-transform', open && 'rotate-180')} aria-hidden />
      </button>
      {open && (
        <ul role="listbox" className={cn('animate-pop absolute top-[calc(100%+6px)] z-50 w-44 overflow-hidden rounded-2xl border border-line bg-white py-1.5 text-charcoal shadow-lift', align === 'right' ? 'right-0' : 'left-0')}>
          {LANGS.map((x) => (
            <li key={x.code} role="option" aria-selected={x.code === lang}>
              <button
                type="button"
                onClick={() => {
                  setLang(x.code as Lang);
                  setOpen(false);
                }}
                className="flex w-full items-center justify-between px-4 py-2.5 text-left text-[14px] hover:bg-sand"
              >
                <span>
                  <span className="mr-2 inline-block w-6 text-[11px] font-bold text-muted">{x.short}</span>
                  {x.label}
                </span>
                {x.code === lang && <Check className="size-4 text-forest" />}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/* ───────────────────────── Account menu ───────────────────────── */

export function initials(name: string) {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0]?.toUpperCase()).join('');
}

export function AccountMenu() {
  const { user, isStaff, logout } = useAuth();
  const db = useData();
  const { t, num } = useI18n();
  const toast = useToast();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useClickOutside(ref, () => setOpen(false), open);
  const location = useLocation();
  useEffect(() => setOpen(false), [location.pathname]);

  if (!user) {
    return (
      <Link to="/login" className="inline-flex h-10 items-center gap-2 rounded-full px-3 text-[13.5px] font-semibold text-forest hover:bg-sand">
        <User className="size-[18px]" aria-hidden />
        <span className="hidden xl:inline">{t('nav.signIn')}</span>
      </Link>
    );
  }
  const unread = db.notifications.filter((n) => n.audience === user.id && !n.read).length;
  const item = 'flex items-center gap-3 px-4 py-2.5 text-[14px] hover:bg-sand';
  return (
    <div ref={ref} className="relative">
      <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-haspopup="menu" className="relative inline-flex h-10 items-center gap-2 rounded-full pl-1 pr-3 hover:bg-sand">
        <span className="flex size-8 items-center justify-center rounded-full bg-sage text-[12px] font-bold text-forest-950">{initials(user.name)}</span>
        <span className="hidden max-w-28 truncate text-[13.5px] font-semibold text-forest xl:inline">{user.name.split(' ')[0]}</span>
        {unread > 0 && <span className="absolute left-7 top-1 size-2.5 rounded-full bg-orange ring-2 ring-cream" aria-label={t('notifications.unread', { count: unread })} />}
      </button>
      {open && (
        <div role="menu" className="animate-pop absolute right-0 top-[calc(100%+6px)] z-50 w-64 overflow-hidden rounded-2xl border border-line bg-white py-1.5 shadow-lift">
          <div className="border-b border-line px-4 pb-3 pt-2">
            <p className="truncate text-[14px] font-bold text-forest">{user.name}</p>
            <p className="truncate text-[12.5px] text-muted">{user.email}</p>
            {user.role === 'customer' && (
              <p className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-orange-50 px-2.5 py-1 text-[12px] font-semibold text-orange-700">
                <Sparkles className="size-3.5" /> {t('loyalty.pointsShort', { points: num(user.loyaltyPoints) })}
              </p>
            )}
          </div>
          <Link role="menuitem" to="/account" className={item}><User className="size-4 text-sage-700" />{t('account.title')}</Link>
          <Link role="menuitem" to="/account/orders" className={item}><Package className="size-4 text-sage-700" />{t('account.orders')}</Link>
          <Link role="menuitem" to="/account/lists" className={item}><ListChecks className="size-4 text-sage-700" />{t('account.lists')}</Link>
          <Link role="menuitem" to="/account/notifications" className={item}>
            <Bell className="size-4 text-sage-700" />
            <span className="flex-1">{t('account.notifications')}</span>
            {unread > 0 && <span className="rounded-full bg-orange px-2 text-[11px] font-bold text-forest-950">{unread}</span>}
          </Link>
          {isStaff && (
            <Link role="menuitem" to="/admin" className={cn(item, 'border-t border-line font-semibold text-forest')}>
              <LayoutDashboard className="size-4" />
              {t('nav.adminPanel')}
            </Link>
          )}
          <button
            role="menuitem"
            type="button"
            onClick={() => {
              logout();
              toast.info(t('toast.loggedOut'));
              navigate('/');
            }}
            className={cn(item, 'w-full border-t border-line text-left text-danger')}
          >
            <LogOut className="size-4" />
            {t('nav.signOut')}
          </button>
        </div>
      )}
    </div>
  );
}

/* ───────────────────────── Catalog mega-menu ───────────────────────── */

export function CatalogMenu() {
  const { t, l } = useI18n();
  const { categories, countByCategory } = useCatalog();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const location = useLocation();
  useClickOutside(ref, () => setOpen(false), open);
  useEffect(() => setOpen(false), [location.pathname, location.search]);
  const season = seasonalCollections.find((s) => s.season === currentSeason())!;

  return (
    <div ref={ref} className="static">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className={cn('inline-flex h-9 items-center gap-2 rounded-full px-4 text-[13.5px] font-bold transition-colors', open ? 'bg-forest text-cream' : 'bg-sage-100 text-forest hover:bg-sage-200')}
      >
        <LayoutGrid className="size-4" aria-hidden />
        {t('nav.catalog')}
        <ChevronDown className={cn('size-3.5 transition-transform', open && 'rotate-180')} aria-hidden />
      </button>
      {open && (
        <div className="animate-pop absolute inset-x-0 top-full z-40 border-b border-line bg-cream shadow-lift">
          <div className="container-page grid gap-8 py-8 lg:grid-cols-[1fr_300px]">
            <div className="grid grid-cols-2 gap-2 md:grid-cols-3 xl:grid-cols-4">
              {categories.map((c) => (
                <Link key={c.id} to={`/category/${c.slug}`} className="group flex items-center gap-3.5 rounded-2xl p-2.5 hover:bg-white">
                  <img src={c.image} alt="" className="size-14 shrink-0 rounded-xl object-cover" loading="lazy" />
                  <span className="min-w-0">
                    <span className="block truncate text-[14.5px] font-semibold text-charcoal group-hover:text-forest">{l(c.name)}</span>
                    <span className="text-[12.5px] text-muted">{t('catalog.productsCount', { count: countByCategory.get(c.id) ?? 0 })}</span>
                  </span>
                </Link>
              ))}
              <Link to="/shop" className="flex items-center gap-2 rounded-2xl p-2.5 pl-4 text-[14px] font-bold text-forest hover:bg-white">
                {t('catalog.allProducts')} <ArrowRight className="size-4" />
              </Link>
            </div>
            <Link to="/seasonal" className="group relative hidden min-h-56 overflow-hidden rounded-3xl lg:block">
              <img src={season.image} alt="" className="img-zoom absolute inset-0 size-full object-cover" />
              <span className="absolute inset-0 bg-gradient-to-t from-forest-950/85 to-transparent" />
              <span className="absolute inset-x-5 bottom-5 text-cream">
                <span className="eyebrow text-orange">{t('home.seasonal.eyebrow')}</span>
                <span className="mt-1 block font-display text-3xl font-semibold">{l(season.title)}</span>
              </span>
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}

export function HeaderIconLink({ to, label, count, children }: { to: string; label: string; count?: number; children: ReactNode }) {
  return (
    <Link to={to} aria-label={label} title={label} className="relative inline-flex size-10 items-center justify-center rounded-full text-forest hover:bg-sand">
      {children}
      {!!count && <span className="absolute -right-0.5 -top-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-orange px-1 text-[10.5px] font-bold text-forest-950">{count}</span>}
    </Link>
  );
}

