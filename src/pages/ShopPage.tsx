import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { ChevronDown, SearchX, SlidersHorizontal, X } from 'lucide-react';
import type { ProductTag } from '@/types';
import { useI18n } from '@/i18n';
import { useCatalog } from '@/hooks/useCatalog';
import { useTitle } from '@/hooks';
import { finalPrice, queryProducts, type SortKey } from '@/features/catalog';
import { cn } from '@/utils/misc';
import { Breadcrumbs, EmptyState } from '@/components/ui/Display';
import { Button } from '@/components/ui/Button';
import { Checkbox } from '@/components/ui/Form';
import { Drawer } from '@/components/ui/Overlay';
import { ProductGrid } from '@/components/product/ProductCard';
import NotFoundPage from './NotFoundPage';

const PAGE = 12;
const TAGS: ProductTag[] = ['organic', 'local', 'vegan', 'glutenFree', 'farm', 'new'];
const list = (v: string | null) => (v ? v.split(',').filter(Boolean) : []);

function FilterGroup({ title, children, defaultOpen = true }: { title: string; children: ReactNode; defaultOpen?: boolean }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="border-b border-line py-5">
      <button type="button" onClick={() => setOpen((o) => !o)} className="flex w-full items-center justify-between text-left text-[14px] font-bold text-forest" aria-expanded={open}>
        {title}
        <ChevronDown className={cn('size-4 transition-transform', open && 'rotate-180')} />
      </button>
      {open && <div className="mt-4 space-y-3">{children}</div>}
    </div>
  );
}

export default function ShopPage() {
  const { slug } = useParams();
  const { t, l, money } = useI18n();
  const { active, categories, brands, categoryBySlug, countByCategory } = useCatalog();
  const [params, setParams] = useSearchParams();
  const [visible, setVisible] = useState(PAGE);
  const [filtersOpen, setFiltersOpen] = useState(false);

  const routeCategory = slug ? categoryBySlug.get(slug) : undefined;
  const q = params.get('q') ?? '';
  const catSlugs = routeCategory ? [routeCategory.slug] : list(params.get('cat'));
  const brandSlugs = list(params.get('brand'));
  const tags = list(params.get('tags')) as ProductTag[];
  const sort = (params.get('sort') as SortKey) || undefined;
  const min = params.get('min');
  const max = params.get('max');
  const onSale = params.get('sale') === '1';
  const inStock = params.get('stock') === '1';
  const [minInput, setMinInput] = useState(min ?? '');
  const [maxInput, setMaxInput] = useState(max ?? '');
  useEffect(() => {
    setMinInput(min ?? '');
    setMaxInput(max ?? '');
  }, [min, max]);

  const update = (patch: Record<string, string | null>) => {
    const next = new URLSearchParams(params);
    Object.entries(patch).forEach(([k, v]) => (v ? next.set(k, v) : next.delete(k)));
    setParams(next, { replace: true });
    setVisible(PAGE);
  };
  const toggleIn = (key: string, values: string[], value: string) =>
    update({ [key]: (values.includes(value) ? values.filter((x) => x !== value) : [...values, value]).join(',') || null });

  const results = useMemo(
    () =>
      queryProducts(
        active,
        {
          q,
          categoryIds: catSlugs.map((s) => categoryBySlug.get(s)?.id).filter(Boolean) as string[],
          brandIds: brandSlugs.map((s) => brands.find((b) => b.slug === s)?.id).filter(Boolean) as string[],
          minPrice: min ? Number(min) : undefined,
          maxPrice: max ? Number(max) : undefined,
          onSale,
          inStock,
          tags,
          sort,
        },
        { brands, categories },
      ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [active, q, catSlugs.join(), brandSlugs.join(), min, max, onSale, inStock, tags.join(), sort, brands, categories],
  );
  const priceCeiling = Math.ceil(Math.max(...active.map(finalPrice), 0));

  const title = routeCategory ? l(routeCategory.name) : q ? t('shop.resultsFor', { query: q }) : t('shop.title');
  useTitle(title);
  if (slug && !routeCategory) return <NotFoundPage />;

  const chips: { label: string; clear: () => void }[] = [
    ...(q ? [{ label: `“${q}”`, clear: () => update({ q: null }) }] : []),
    ...(!routeCategory ? catSlugs.map((s) => ({ label: l(categoryBySlug.get(s)?.name), clear: () => toggleIn('cat', catSlugs, s) })) : []),
    ...brandSlugs.map((s) => ({ label: brands.find((b) => b.slug === s)?.name ?? s, clear: () => toggleIn('brand', brandSlugs, s) })),
    ...tags.map((tag) => ({ label: t(`tags.${tag}`), clear: () => toggleIn('tags', tags, tag) })),
    ...(min || max ? [{ label: `${min ? money(Number(min)) : '0'} – ${max ? money(Number(max)) : '∞'}`, clear: () => update({ min: null, max: null }) }] : []),
    ...(onSale ? [{ label: t('shop.onSale'), clear: () => update({ sale: null }) }] : []),
    ...(inStock ? [{ label: t('shop.inStockOnly'), clear: () => update({ stock: null }) }] : []),
  ];
  const clearAll = () => setParams(new URLSearchParams(), { replace: true });

  const filters = (
    <div>
      {!routeCategory && (
        <FilterGroup title={t('nav.categories')}>
          {categories.map((c) => (
            <Checkbox key={c.id} checked={catSlugs.includes(c.slug)} onChange={() => toggleIn('cat', catSlugs, c.slug)} label={<span className="flex w-full justify-between gap-2">{l(c.name)} <span className="text-muted">{countByCategory.get(c.id) ?? 0}</span></span>} />
          ))}
        </FilterGroup>
      )}
      <FilterGroup title={t('shop.price')}>
        <form
          className="flex items-center gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            update({ min: minInput || null, max: maxInput || null });
          }}
        >
          <input type="number" min={0} inputMode="decimal" value={minInput} onChange={(e) => setMinInput(e.target.value)} placeholder="0" aria-label={t('shop.minPrice')} className="h-10 w-full rounded-xl border border-line bg-white px-3 text-sm outline-none focus:border-forest" />
          <span className="text-muted">–</span>
          <input type="number" min={0} inputMode="decimal" value={maxInput} onChange={(e) => setMaxInput(e.target.value)} placeholder={String(priceCeiling)} aria-label={t('shop.maxPrice')} className="h-10 w-full rounded-xl border border-line bg-white px-3 text-sm outline-none focus:border-forest" />
          <Button type="submit" size="sm" variant="soft">{t('common.apply')}</Button>
        </form>
        <div className="flex flex-wrap gap-1.5">
          {[[0, 20], [20, 50], [50, 100], [100, null]].map(([a, b]) => (
            <button key={`${a}-${b}`} type="button" onClick={() => update({ min: a ? String(a) : null, max: b ? String(b) : null })} className="rounded-full border border-line bg-white px-3 py-1 text-[12px] hover:border-forest">
              {b ? `${a}–${b}` : `${a}+`} TMT
            </button>
          ))}
        </div>
      </FilterGroup>
      <FilterGroup title={t('shop.brands')}>
        {brands.map((b) => (
          <Checkbox key={b.id} checked={brandSlugs.includes(b.slug)} onChange={() => toggleIn('brand', brandSlugs, b.slug)} label={b.name} />
        ))}
      </FilterGroup>
      <FilterGroup title={t('shop.dietary')}>
        {TAGS.map((tag) => (
          <Checkbox key={tag} checked={tags.includes(tag)} onChange={() => toggleIn('tags', tags, tag)} label={t(`tags.${tag}`)} />
        ))}
      </FilterGroup>
      <FilterGroup title={t('shop.availability')}>
        <Checkbox checked={inStock} onChange={() => update({ stock: inStock ? null : '1' })} label={t('shop.inStockOnly')} />
        <Checkbox checked={onSale} onChange={() => update({ sale: onSale ? null : '1' })} label={t('shop.onSale')} />
      </FilterGroup>
    </div>
  );

  return (
    <>
      {routeCategory ? (
        <header className="container-page pt-6">
          <Breadcrumbs items={[{ label: t('nav.categories'), to: '/categories' }, { label: l(routeCategory.name) }]} />
          <div className="mt-6 grid overflow-hidden rounded-[32px] bg-forest text-cream md:grid-cols-2">
            <div className="flex flex-col justify-center p-8 sm:p-12">
              <p className="eyebrow text-orange">{t('catalog.productsCount', { count: countByCategory.get(routeCategory.id) ?? 0 })}</p>
              <h1 className="mt-4 font-display text-[48px] font-semibold leading-[0.95] sm:text-[64px]">{l(routeCategory.name)}</h1>
              <p className="mt-5 max-w-md text-[15.5px] leading-relaxed text-cream/75">{l(routeCategory.description)}</p>
            </div>
            <img src={routeCategory.image} alt="" className="h-56 w-full object-cover md:h-full md:max-h-[380px]" />
          </div>
        </header>
      ) : (
        <header className="container-page pt-6">
          <Breadcrumbs items={[{ label: t('shop.title') }]} />
          <h1 className="mt-6 font-display text-[44px] font-semibold leading-[1] text-forest sm:text-[60px]">{title}</h1>
          <p className="mt-3 max-w-2xl text-[15.5px] text-muted">{t('shop.subtitle')}</p>
        </header>
      )}

      <div className="container-page grid gap-10 pb-24 pt-10 lg:grid-cols-[260px_1fr]">
        <aside className="hidden lg:block" aria-label={t('shop.filters')}>
          <div className="sticky top-36">
            <div className="flex items-center justify-between">
              <h2 className="eyebrow text-muted">{t('shop.filters')}</h2>
              {chips.length > 0 && <button type="button" onClick={clearAll} className="text-[12.5px] font-semibold text-orange-700 hover:underline">{t('shop.clearAll')}</button>}
            </div>
            {filters}
          </div>
        </aside>

        <div className="min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-5">
            <p className="text-[14px] text-muted" aria-live="polite">{t('shop.showing', { shown: Math.min(visible, results.length), total: results.length })}</p>
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" className="lg:hidden" onClick={() => setFiltersOpen(true)} icon={<SlidersHorizontal className="size-4" />}>
                {t('shop.filters')} {chips.length > 0 && `(${chips.length})`}
              </Button>
              <label className="sr-only" htmlFor="sort">{t('shop.sortBy')}</label>
              <div className="relative">
                <select id="sort" value={sort ?? ''} onChange={(e) => update({ sort: e.target.value || null })} className="h-9 appearance-none rounded-full border border-line bg-white pl-4 pr-9 text-[13px] font-semibold outline-none focus:border-forest">
                  <option value="">{q ? t('shop.sort.relevance') : t('shop.sort.popular')}</option>
                  {q && <option value="popular">{t('shop.sort.popular')}</option>}
                  <option value="newest">{t('shop.sort.newest')}</option>
                  <option value="priceAsc">{t('shop.sort.priceAsc')}</option>
                  <option value="priceDesc">{t('shop.sort.priceDesc')}</option>
                  <option value="rating">{t('shop.sort.rating')}</option>
                </select>
                <ChevronDown className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-muted" />
              </div>
            </div>
          </div>
          {chips.length > 0 && (
            <div className="mt-4 flex flex-wrap gap-2">
              {chips.map((c) => (
                <button key={c.label} type="button" onClick={c.clear} className="inline-flex items-center gap-1.5 rounded-full bg-sage-100 px-3 py-1.5 text-[12.5px] font-semibold text-forest hover:bg-sage-200">
                  {c.label} <X className="size-3.5" aria-label={t('common.remove')} />
                </button>
              ))}
            </div>
          )}

          {results.length === 0 ? (
            <EmptyState
              className="mt-10"
              icon={<SearchX className="size-7" />}
              title={t('shop.emptyTitle')}
              text={t('shop.emptyText')}
              action={<Button onClick={clearAll}>{t('shop.clearAll')}</Button>}
            />
          ) : (
            <>
              <ProductGrid products={results.slice(0, visible)} className="mt-8" />
              {visible < results.length && (
                <div className="mt-14 flex flex-col items-center gap-3">
                  <div className="h-1 w-48 overflow-hidden rounded-full bg-sand">
                    <div className="h-full bg-forest" style={{ width: `${(visible / results.length) * 100}%` }} />
                  </div>
                  <Button variant="outline" onClick={() => setVisible((v) => v + PAGE)}>{t('shop.loadMore')}</Button>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      <Drawer
        open={filtersOpen}
        onClose={() => setFiltersOpen(false)}
        side="left"
        title={t('shop.filters')}
        footer={
          <div className="grid grid-cols-2 gap-2">
            <Button variant="outline" onClick={clearAll}>{t('shop.clearAll')}</Button>
            <Button onClick={() => setFiltersOpen(false)}>{t('shop.showResults', { count: results.length })}</Button>
          </div>
        }
      >
        <div className="px-5">{filters}</div>
      </Drawer>
    </>
  );
}
