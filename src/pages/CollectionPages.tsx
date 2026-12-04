import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Copy, Trophy } from 'lucide-react';
import { useI18n } from '@/i18n';
import { useData } from '@/context/DataContext';
import { useToast } from '@/context/ToastContext';
import { useCatalog } from '@/hooks/useCatalog';
import { useTitle } from '@/hooks';
import { currentSeason, seasonalCollections } from '@/data/recipes';
import { isOnSale } from '@/features/catalog';
import { copyText, cn } from '@/utils/misc';
import { toISODate } from '@/utils/format';
import { PageHeader } from '@/components/ui/Display';
import { ButtonLink } from '@/components/ui/Button';
import { ProductCard, ProductGrid } from '@/components/product/ProductCard';

export function CategoriesPage() {
  const { t, l } = useI18n();
  const { categories, countByCategory, active } = useCatalog();
  useTitle(t('nav.categories'));
  return (
    <>
      <PageHeader crumbs={[{ label: t('nav.categories') }]} eyebrow={t('home.categories.eyebrow')} title={t('categories.title')} text={t('categories.text')} />
      <div className="container-page space-y-6 py-14 lg:py-20">
        {categories.map((c, i) => {
          const top = active.filter((p) => p.categoryId === c.id).sort((a, b) => b.soldCount - a.soldCount).slice(0, 3);
          return (
            <section key={c.id} className={cn('grid overflow-hidden rounded-[30px] border border-line bg-white md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]', i % 2 === 1 && 'md:[&>*:first-child]:order-2')}>
              <Link to={`/category/${c.slug}`} className="group relative isolate block min-h-64 overflow-hidden">
                <img src={c.image} alt="" loading="lazy" className="img-zoom absolute inset-0 -z-10 size-full object-cover" />
                <span className="absolute inset-0 -z-10 bg-gradient-to-t from-forest-950/70 to-transparent" />
                <span className="absolute bottom-6 left-6 right-6 text-cream">
                  <span className="block font-display text-[40px] font-semibold leading-none">{l(c.name)}</span>
                  <span className="mt-2 block text-[13px] text-cream/80">{t('catalog.productsCount', { count: countByCategory.get(c.id) ?? 0 })}</span>
                </span>
              </Link>
              <div className="flex flex-col p-6 sm:p-8">
                <p className="max-w-xl text-[15px] leading-relaxed text-muted">{l(c.description)}</p>
                <div className="mt-6 grid grid-cols-3 gap-3 sm:gap-4">
                  {top.map((p) => (
                    <Link key={p.id} to={`/product/${p.slug}`} className="group">
                      <img src={p.images[0]} alt="" loading="lazy" className="aspect-square w-full rounded-2xl object-cover" />
                      <span className="mt-2 line-clamp-2 block text-[13px] font-semibold leading-snug group-hover:underline">{l(p.name)}</span>
                    </Link>
                  ))}
                </div>
                <ButtonLink to={`/category/${c.slug}`} variant="outline" className="mt-6 self-start">
                  {t('categories.shopCategory')} <ArrowRight className="size-4" />
                </ButtonLink>
              </div>
            </section>
          );
        })}
      </div>
    </>
  );
}

export function BestSellersPage() {
  const { t, l, num } = useI18n();
  const { active, categoryById } = useCatalog();
  useTitle(t('nav.bestSellers'));
  const ranked = useMemo(() => [...active].sort((a, b) => b.soldCount - a.soldCount), [active]);
  const podium = ranked.slice(0, 3);
  return (
    <>
      <PageHeader crumbs={[{ label: t('nav.bestSellers') }]} eyebrow={t('home.bestSellers.eyebrow')} title={t('bestSellers.title')} text={t('bestSellers.text')} />
      <div className="container-page py-14 lg:py-20">
        <div className="grid gap-5 md:grid-cols-3">
          {podium.map((p, i) => (
            <Link key={p.id} to={`/product/${p.slug}`} className="group relative isolate flex min-h-[380px] flex-col justify-end overflow-hidden rounded-[30px] p-7 text-cream">
              <img src={p.images[0]} alt="" className="img-zoom absolute inset-0 -z-10 size-full object-cover" />
              <span className="absolute inset-0 -z-10 bg-gradient-to-t from-forest-950/90 via-forest-950/30 to-transparent" />
              <span className="absolute left-6 top-6 flex items-center gap-2 rounded-full bg-cream px-3.5 py-1.5 text-[13px] font-bold text-forest">
                <Trophy className="size-4 text-orange-700" /> №{i + 1}
              </span>
              <span className="eyebrow text-sage-200">{l(categoryById.get(p.categoryId)?.name)}</span>
              <span className="mt-2 font-display text-[34px] font-semibold leading-none">{l(p.name)}</span>
              <span className="mt-2 text-[13px] text-cream/75">{t('bestSellers.sold', { count: num(p.soldCount) })}</span>
            </Link>
          ))}
        </div>
        <h2 className="mb-8 mt-20 font-display text-[36px] font-semibold text-forest">{t('bestSellers.ranking')}</h2>
        <ProductGrid products={ranked.slice(3, 23)} />
      </div>
    </>
  );
}

export function OffersPage() {
  const { t, l, money, date } = useI18n();
  const db = useData();
  const toast = useToast();
  const { active } = useCatalog();
  useTitle(t('nav.offers'));
  const offers = useMemo(() => active.filter(isOnSale).sort((a, b) => (b.discountPercent ?? 0) - (a.discountPercent ?? 0)), [active]);
  const today = toISODate(new Date());
  const coupons = db.coupons.filter((c) => c.active && (!c.expiresAt || c.expiresAt >= today) && (c.usageLimit === undefined || c.usedCount < c.usageLimit));
  const copy = async (code: string) => ((await copyText(code)) ? toast.success(t('toast.codeCopied', { code })) : toast.error(t('toast.copyFailed')));
  return (
    <>
      <PageHeader crumbs={[{ label: t('nav.offers') }]} eyebrow={t('offers.eyebrow')} title={t('offers.title')} text={t('offers.text')} />
      <div className="container-page py-14 lg:py-20">
        <h2 className="font-display text-[32px] font-semibold text-forest">{t('offers.codes')}</h2>
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {coupons.map((c) => (
            <div key={c.id} className="relative flex flex-col justify-between overflow-hidden rounded-[24px] bg-orange-50 p-6">
              <span className="absolute -right-4 top-1/2 size-8 -translate-y-1/2 rounded-full bg-cream" aria-hidden />
              <span className="absolute -left-4 top-1/2 size-8 -translate-y-1/2 rounded-full bg-cream" aria-hidden />
              <p className="font-display text-[30px] font-semibold leading-none text-forest">
                {c.type === 'percent' ? `−${c.value}%` : c.type === 'fixed' ? `−${money(c.value)}` : t('offers.freeDelivery')}
              </p>
              <p className="mt-2 text-[13.5px] text-muted">{l(c.description)}</p>
              {c.expiresAt && <p className="mt-1 text-[12px] text-muted">{t('offers.validUntil', { date: date(c.expiresAt) })}</p>}
              <button type="button" onClick={() => copy(c.code)} className="mt-5 inline-flex items-center justify-between rounded-full border border-dashed border-orange-700/50 bg-white px-4 py-2.5 font-mono text-[15px] font-bold tracking-wider text-forest hover:border-orange-700">
                {c.code} <Copy className="size-4 text-orange-700" aria-label={t('common.copy')} />
              </button>
            </div>
          ))}
        </div>
        <h2 className="mb-8 mt-20 font-display text-[32px] font-semibold text-forest">{t('offers.discounted', { count: offers.length })}</h2>
        <ProductGrid products={offers} />
      </div>
    </>
  );
}

export function SeasonalPage() {
  const { t, l } = useI18n();
  const { productById } = useCatalog();
  useTitle(t('nav.seasonal'));
  const now = currentSeason();
  const ordered = [...seasonalCollections].sort((a, b) => Number(b.season === now) - Number(a.season === now));
  return (
    <>
      <PageHeader crumbs={[{ label: t('nav.seasonal') }]} eyebrow={t('seasonal.eyebrow')} title={t('seasonal.title')} text={t('seasonal.text')} />
      <nav className="sticky top-[68px] z-30 border-b border-line bg-cream/95 backdrop-blur lg:top-[129px]" aria-label={t('nav.seasonal')}>
        <div className="container-page no-scrollbar flex gap-2 overflow-x-auto py-3">
          {ordered.map((c) => (
            <a key={c.season} href={`#/seasonal`} onClick={(e) => { e.preventDefault(); document.getElementById(`season-${c.season}`)?.scrollIntoView({ behavior: 'smooth' }); }} className={cn('shrink-0 rounded-full border px-4 py-1.5 text-[13px] font-semibold', c.season === now ? 'border-forest bg-forest text-cream' : 'border-line bg-white hover:border-forest')}>
              {l(c.title)}
            </a>
          ))}
        </div>
      </nav>
      <div className="container-page space-y-24 py-14 lg:py-20">
        {ordered.map((c) => {
          const items = c.productIds.map((id) => productById.get(id)).filter((p): p is NonNullable<typeof p> => !!p && p.status === 'active');
          return (
            <section key={c.season} id={`season-${c.season}`} className="scroll-mt-48">
              <div className="relative isolate grid overflow-hidden rounded-[32px] text-cream lg:min-h-[420px]">
                <img src={c.image} alt="" loading="lazy" className="absolute inset-0 -z-10 size-full object-cover" />
                <span className="absolute inset-0 -z-10 bg-gradient-to-r from-forest-950/85 via-forest-950/50 to-transparent" />
                <div className="flex max-w-xl flex-col justify-end p-8 sm:p-12">
                  {c.season === now && <span className="mb-4 self-start rounded-full bg-orange px-3 py-1 text-[11px] font-bold uppercase tracking-[0.18em] text-forest-950">{t('seasonal.now')}</span>}
                  <p className="font-display text-xl italic text-sage-200">{l(c.subtitle)}</p>
                  <h2 className="mt-2 font-display text-[52px] font-semibold leading-[0.95] sm:text-[68px]">{l(c.title)}</h2>
                  <p className="mt-4 text-[15.5px] leading-relaxed text-cream/80">{l(c.description)}</p>
                </div>
              </div>
              <div className="mt-10 grid grid-cols-2 gap-x-4 gap-y-9 sm:gap-x-6 md:grid-cols-3 xl:grid-cols-4">
                {items.map((p) => <ProductCard key={p.id} product={p} />)}
              </div>
            </section>
          );
        })}
      </div>
    </>
  );
}
