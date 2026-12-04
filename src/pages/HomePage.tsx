import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ArrowUpRight, Clock, Copy, Leaf, PackageCheck, Recycle, ShieldCheck, Sprout, Truck, Users } from 'lucide-react';
import { useI18n } from '@/i18n';
import { useData } from '@/context/DataContext';
import { useToast } from '@/context/ToastContext';
import { useCatalog } from '@/hooks/useCatalog';
import { useNow, useTitle } from '@/hooks';
import { currentSeason, recipes, seasonalCollections } from '@/data/recipes';
import { finalPrice, isOnSale } from '@/features/catalog';
import { deliveryDays, nextAvailableSlot, slotLabel } from '@/features/delivery';
import { addDays, toISODate } from '@/utils/format';
import { copyText, cn } from '@/utils/misc';
import { ButtonLink } from '@/components/ui/Button';
import { Badge, Price, SectionHeading, Segmented } from '@/components/ui/Display';
import { ProductGrid, ProductRail } from '@/components/product/ProductCard';
import { AddToCartControl } from '@/components/product/ProductActions';
import { NewsletterSection } from '@/components/layout/Footer';

function Hero() {
  const { t, l, date } = useI18n();
  const db = useData();
  const now = useNow();
  const season = seasonalCollections.find((s) => s.season === currentSeason(now))!;
  const next = useMemo(() => nextAvailableSlot(deliveryDays(db.settings, db.settings.zones[0], db.orders, now)), [db.settings, db.orders, now]);
  const nextDay = next ? (next.date === toISODate(now) ? t('delivery.today') : next.date === toISODate(addDays(now, 1)) ? t('delivery.tomorrow') : date(next.date, 'weekdayDay')) : '';

  return (
    <section className="container-page pt-5 lg:pt-8">
      <div className="grid gap-5 lg:grid-cols-12">
        <div className="relative isolate overflow-hidden rounded-[32px] bg-forest lg:col-span-8">
          <img src="images/editorial/hero-market.webp" alt={t('home.hero.imageAlt')} className="absolute inset-0 -z-10 size-full object-cover" fetchPriority="high" />
          <div className="absolute inset-0 -z-10 bg-gradient-to-t from-forest-950/90 via-forest-950/45 to-forest-950/10 lg:bg-gradient-to-r lg:from-forest-950/85 lg:via-forest-950/40 lg:to-transparent" />
          <div className="flex min-h-[540px] flex-col justify-end p-7 sm:p-10 lg:min-h-[660px] lg:max-w-[640px] lg:p-14">
            <p className="eyebrow text-orange">{t('home.hero.eyebrow', { season: l(season.title), year: now.getFullYear() })}</p>
            <h1 className="mt-5 font-display text-[54px] font-medium leading-[0.92] text-cream sm:text-7xl lg:text-[92px]">
              {t('home.hero.titleLine1')}
              <br />
              <em className="font-medium text-sage-200">{t('home.hero.titleLine2')}</em>
            </h1>
            <p className="mt-6 max-w-md text-[16px] leading-relaxed text-cream/85">{t('home.hero.text')}</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <ButtonLink to="/shop" variant="accent" size="lg">
                {t('home.hero.cta')} <ArrowRight className="size-4" />
              </ButtonLink>
              <ButtonLink to="/seasonal" variant="outlineLight" size="lg">
                {t('home.hero.secondary')}
              </ButtonLink>
            </div>
          </div>
        </div>

        <div className="grid gap-5 sm:grid-cols-2 lg:col-span-4 lg:grid-cols-1 lg:grid-rows-[1fr_auto]">
          <Link to="/category/vegetables" className="group relative isolate min-h-[300px] overflow-hidden rounded-[32px]">
            <img src="images/editorial/hero-vegetables.webp" alt="" className="img-zoom absolute inset-0 -z-10 size-full object-cover" />
            <div className="absolute inset-x-4 bottom-4 rounded-[22px] bg-cream/95 p-5 backdrop-blur">
              <p className="eyebrow text-sage-700">{t('home.hero.cardEyebrow')}</p>
              <p className="mt-1.5 flex items-center justify-between gap-3 font-display text-[26px] font-semibold leading-tight text-forest">
                {t('home.hero.cardTitle')}
                <ArrowUpRight className="size-6 shrink-0 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
              </p>
            </div>
          </Link>
          <div className="rounded-[32px] bg-orange-50 p-7">
            <div className="flex items-center gap-3">
              <span className="flex size-11 items-center justify-center rounded-full bg-orange text-forest-950"><Truck className="size-5" /></span>
              <p className="eyebrow text-orange-700">{t('home.hero.deliveryEyebrow')}</p>
            </div>
            <p className="mt-5 font-display text-[34px] font-semibold leading-none text-forest">{next ? `${nextDay}, ${slotLabel(next.slot)}` : t('delivery.noSlots')}</p>
            <p className="mt-3 text-[14px] leading-relaxed text-muted">{t('home.hero.deliveryText', { amount: db.settings.zones[0].freeFrom })}</p>
          </div>
        </div>
      </div>

      <ul className="mt-5 grid grid-cols-2 gap-px overflow-hidden rounded-[24px] border border-line bg-line lg:grid-cols-4">
        {[
          { icon: Leaf, title: t('home.trust.organic'), text: t('home.trust.organicText') },
          { icon: Users, title: t('home.trust.farms'), text: t('home.trust.farmsText') },
          { icon: Clock, title: t('home.trust.fast'), text: t('home.trust.fastText') },
          { icon: ShieldCheck, title: t('home.trust.guarantee'), text: t('home.trust.guaranteeText') },
        ].map(({ icon: Icon, title, text }) => (
          <li key={title} className="flex items-start gap-3.5 bg-cream p-5 lg:p-6">
            <Icon className="mt-0.5 size-5 shrink-0 text-sage-700" aria-hidden />
            <div>
              <p className="text-[14px] font-bold text-forest">{title}</p>
              <p className="mt-0.5 text-[12.5px] leading-snug text-muted">{text}</p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

function ShopByCategory() {
  const { t, l } = useI18n();
  const { categories, countByCategory } = useCatalog();
  const season = seasonalCollections.find((s) => s.season === currentSeason())!;
  return (
    <section className="container-page py-20 lg:py-28">
      <SectionHeading
        eyebrow={t('home.categories.eyebrow')}
        title={t('home.categories.title')}
        text={t('home.categories.text')}
        action={<ButtonLink to="/categories" variant="outline">{t('home.categories.all')} <ArrowRight className="size-4" /></ButtonLink>}
      />
      <div className="mt-12 grid grid-cols-2 gap-4 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
        {categories.map((c, i) => (
          <Link key={c.id} to={`/category/${c.slug}`} className={cn('group relative isolate overflow-hidden rounded-[26px] bg-sand', i === 0 ? 'col-span-2 row-span-2 aspect-square md:aspect-auto' : 'aspect-[4/5] lg:aspect-square')}>
            <img src={c.image} alt="" loading="lazy" className="img-zoom absolute inset-0 -z-10 size-full object-cover" />
            <span className="absolute inset-0 -z-10 bg-gradient-to-t from-forest-950/80 via-forest-950/10 to-transparent" />
            <span className="absolute inset-x-4 bottom-4 flex items-end justify-between gap-2 text-cream sm:inset-x-5 sm:bottom-5">
              <span>
                <span className={cn('block font-display font-semibold leading-tight', i === 0 ? 'text-[34px] sm:text-[44px]' : 'text-[21px] sm:text-[24px]')}>{l(c.name)}</span>
                <span className="text-[12.5px] text-cream/75">{t('catalog.productsCount', { count: countByCategory.get(c.id) ?? 0 })}</span>
              </span>
              <span className="hidden size-9 shrink-0 items-center justify-center rounded-full bg-cream/15 backdrop-blur transition-colors group-hover:bg-orange group-hover:text-forest-950 sm:flex">
                <ArrowUpRight className="size-4" />
              </span>
            </span>
          </Link>
        ))}
        <Link to="/seasonal" className="group col-span-2 flex aspect-[2/1] flex-col justify-between rounded-[26px] bg-forest p-5 text-cream sm:p-6 md:col-span-1 md:aspect-[4/5] lg:col-span-2 lg:aspect-auto">
          <Sprout className="size-8 text-orange" aria-hidden />
          <span>
            <span className="eyebrow text-sage-200">{t('home.seasonal.eyebrow')}</span>
            <span className="mt-2 block font-display text-[26px] font-semibold leading-tight">{l(season.title)}</span>
            <span className="mt-3 inline-flex items-center gap-1.5 text-[13px] font-semibold text-orange">
              {t('home.seasonal.explore')} <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
            </span>
          </span>
        </Link>
      </div>
    </section>
  );
}

function SeasonalSection() {
  const { t, l } = useI18n();
  const { productById } = useCatalog();
  const season = seasonalCollections.find((s) => s.season === currentSeason())!;
  const products = season.productIds.map((id) => productById.get(id)).filter((p) => p && p.status === 'active') as NonNullable<ReturnType<typeof productById.get>>[];
  return (
    <section className="overflow-hidden bg-forest py-20 text-cream lg:py-28">
      <div className="container-page grid gap-12 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <p className="eyebrow text-orange">{t('home.seasonal.eyebrow')}</p>
          <h2 className="mt-4 font-display text-[52px] font-semibold leading-[0.95] lg:text-[68px]">{l(season.title)}</h2>
          <p className="mt-3 font-display text-xl italic text-sage-200">{l(season.subtitle)}</p>
          <p className="mt-6 max-w-sm text-[15.5px] leading-relaxed text-cream/75">{l(season.description)}</p>
          <ButtonLink to="/seasonal" variant="light" className="mt-8">
            {t('home.seasonal.explore')} <ArrowRight className="size-4" />
          </ButtonLink>
          <div className="relative mt-10 hidden aspect-[4/3] overflow-hidden rounded-[26px] lg:block">
            <img src={season.image} alt="" loading="lazy" className="size-full object-cover" />
          </div>
        </div>
        <div className="min-w-0 lg:col-span-8">
          <ProductRail products={products} tone="dark" header={<p className="text-[14px] text-cream/60">{t('home.seasonal.count', { count: products.length })}</p>} />
        </div>
      </div>
    </section>
  );
}

function BestSellers() {
  const { t, l } = useI18n();
  const { active, categories } = useCatalog();
  const [tab, setTab] = useState('all');
  const tabs = ['all', 'cat-fruits', 'cat-vegetables', 'cat-dairy', 'cat-bakery', 'cat-drinks'];
  const products = useMemo(
    () => active.filter((p) => p.stock > 0 && (tab === 'all' || p.categoryId === tab)).sort((a, b) => b.soldCount - a.soldCount).slice(0, 8),
    [active, tab],
  );
  return (
    <section className="container-page py-20 lg:py-28">
      <SectionHeading
        eyebrow={t('home.bestSellers.eyebrow')}
        title={t('home.bestSellers.title')}
        action={<ButtonLink to="/best-sellers" variant="outline">{t('common.viewAll')} <ArrowRight className="size-4" /></ButtonLink>}
      />
      <Segmented
        className="mt-8"
        value={tab}
        onChange={setTab}
        options={tabs.map((id) => ({ value: id, label: id === 'all' ? t('common.all') : l(categories.find((c) => c.id === id)!.name) }))}
      />
      <ProductGrid products={products} className="mt-10" />
    </section>
  );
}

function OurStory() {
  const { t } = useI18n();
  return (
    <section className="bg-white py-20 lg:py-28">
      <div className="container-page grid items-center gap-14 lg:grid-cols-2 lg:gap-20">
        <div className="relative pb-16 pr-10 sm:pr-24">
          <div className="aspect-[4/5] overflow-hidden rounded-[32px]">
            <img src="images/editorial/farm-field.webp" alt={t('home.story.imageAlt')} loading="lazy" className="size-full object-cover" />
          </div>
          <div className="absolute bottom-0 right-0 w-[52%] overflow-hidden rounded-[26px] border-[6px] border-white shadow-lift">
            <img src="images/editorial/orchard.webp" alt="" loading="lazy" className="aspect-square w-full object-cover" />
          </div>
          <blockquote className="absolute left-5 top-5 max-w-[240px] rounded-[22px] bg-cream/95 p-5 shadow-soft backdrop-blur">
            <p className="font-display text-[20px] font-medium italic leading-snug text-forest">“{t('home.story.quote')}”</p>
            <footer className="mt-2 text-[12px] font-semibold text-muted">— {t('home.story.quoteAuthor')}</footer>
          </blockquote>
        </div>
        <div>
          <p className="eyebrow text-sage-700">{t('home.story.eyebrow')}</p>
          <h2 className="mt-4 font-display text-[44px] font-semibold leading-[1] text-forest sm:text-[56px]">{t('home.story.title')}</h2>
          <p className="mt-6 text-[16px] leading-relaxed text-muted">{t('home.story.text1')}</p>
          <p className="mt-4 text-[16px] leading-relaxed text-muted">{t('home.story.text2')}</p>
          <dl className="mt-10 grid grid-cols-3 gap-4 border-y border-line py-7">
            {[
              ['120+', t('home.story.statFarms')],
              ['24 h', t('home.story.statHours')],
              ['4.9', t('home.story.statRating')],
            ].map(([n, label]) => (
              <div key={label}>
                <dt className="sr-only">{label}</dt>
                <dd className="font-display text-[44px] font-semibold leading-none text-forest">{n}</dd>
                <dd className="mt-2 text-[12.5px] leading-snug text-muted">{label}</dd>
              </div>
            ))}
          </dl>
          <ul className="mt-8 space-y-4">
            {[
              { icon: Leaf, text: t('home.story.pillarOrganic') },
              { icon: Sprout, text: t('home.story.pillarLocal') },
              { icon: Recycle, text: t('home.story.pillarPackaging') },
            ].map(({ icon: Icon, text }) => (
              <li key={text} className="flex items-center gap-3.5 text-[15px] text-charcoal">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-sage-100 text-sage-700"><Icon className="size-4" /></span>
                {text}
              </li>
            ))}
          </ul>
          <ButtonLink to="/about" variant="primary" className="mt-10">{t('home.story.cta')} <ArrowRight className="size-4" /></ButtonLink>
        </div>
      </div>
    </section>
  );
}

function WeeklyOffers() {
  const { t, l, unit, date } = useI18n();
  const toast = useToast();
  const { active, brandById } = useCatalog();
  const offers = useMemo(() => active.filter((p) => isOnSale(p) && p.stock > 0).sort((a, b) => (b.discountPercent ?? 0) - (a.discountPercent ?? 0)), [active]);
  const [featured, ...rest] = offers;
  const now = new Date();
  const sunday = addDays(now, (7 - now.getDay()) % 7);
  if (!featured) return null;
  const copy = async () => {
    const ok = await copyText('FRESH10');
    if (ok) toast.success(t('toast.codeCopied', { code: 'FRESH10' }));
    else toast.error(t('toast.copyFailed'));
  };
  return (
    <section className="bg-orange-50 py-20 lg:py-28">
      <div className="container-page">
        <SectionHeading
          eyebrow={t('home.offers.eyebrow', { date: date(sunday, 'dayMonth') })}
          title={t('home.offers.title')}
          action={
            <button type="button" onClick={copy} className="group inline-flex items-center gap-3 rounded-full border border-dashed border-orange-700/40 bg-white px-5 py-3 text-left">
              <span className="text-[12.5px] leading-tight text-muted">{t('home.offers.code')}<br /><span className="font-mono text-[16px] font-bold tracking-wider text-forest">FRESH10</span></span>
              <Copy className="size-4 text-orange-700 transition-transform group-hover:scale-110" />
            </button>
          }
        />
        <div className="mt-12 grid gap-5 lg:grid-cols-12">
          <article className="group relative isolate flex min-h-[460px] flex-col justify-end overflow-hidden rounded-[32px] bg-forest p-7 text-cream lg:col-span-5 sm:p-9">
            <img src={featured.images[0]} alt="" loading="lazy" className="img-zoom absolute inset-0 -z-10 size-full object-cover" />
            <div className="absolute inset-0 -z-10 bg-gradient-to-t from-forest-950/95 via-forest-950/40 to-transparent" />
            <span className="absolute left-6 top-6 flex size-24 flex-col items-center justify-center rounded-full bg-orange text-forest-950">
              <span className="font-display text-[36px] font-semibold leading-none">−{featured.discountPercent}%</span>
            </span>
            <p className="eyebrow text-sage-200">{brandById.get(featured.brandId)?.name}</p>
            <Link to={`/product/${featured.slug}`} className="mt-2 font-display text-[40px] font-semibold leading-[1] hover:underline hover:decoration-1 hover:underline-offset-8">{l(featured.name)}</Link>
            <p className="mt-2 text-[14px] text-cream/70">{unit(featured.unit, featured.unitSize)}</p>
            <div className="mt-6 flex items-center justify-between">
              <Price price={finalPrice(featured)} original={featured.price} size="lg" tone="light" />
              <AddToCartControl product={featured} tone="dark" />
            </div>
          </article>
          <div className="grid gap-5 sm:grid-cols-2 lg:col-span-7">
            {rest.slice(0, 4).map((p) => (
              <article key={p.id} className="flex gap-4 rounded-[26px] bg-white p-4">
                <Link to={`/product/${p.slug}`} className="relative w-[42%] shrink-0 overflow-hidden rounded-[20px]">
                  <img src={p.images[0]} alt={l(p.name)} loading="lazy" className="aspect-[4/5] size-full object-cover" />
                  <Badge tone="orange" className="absolute left-2 top-2">−{p.discountPercent}%</Badge>
                </Link>
                <div className="flex min-w-0 flex-1 flex-col py-1">
                  <p className="text-[10.5px] font-bold uppercase tracking-[0.16em] text-muted">{brandById.get(p.brandId)?.name}</p>
                  <Link to={`/product/${p.slug}`} className="mt-1 line-clamp-2 text-[15px] font-semibold leading-snug hover:underline">{l(p.name)}</Link>
                  <p className="mt-1 text-[12.5px] text-muted">{unit(p.unit, p.unitSize)}</p>
                  <div className="mt-auto flex flex-wrap items-end justify-between gap-2 pt-3">
                    <Price price={finalPrice(p)} original={p.price} />
                    <AddToCartControl product={p} />
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
        <div className="mt-10 text-center">
          <ButtonLink to="/offers" variant="primary">{t('home.offers.all', { count: offers.length })} <ArrowRight className="size-4" /></ButtonLink>
        </div>
      </div>
    </section>
  );
}

function RecipesTeaser() {
  const { t, l } = useI18n();
  return (
    <section className="container-page py-20 lg:py-28">
      <SectionHeading
        eyebrow={t('home.recipes.eyebrow')}
        title={t('home.recipes.title')}
        text={t('home.recipes.text')}
        action={<ButtonLink to="/recipes" variant="outline">{t('home.recipes.all')} <ArrowRight className="size-4" /></ButtonLink>}
      />
      <div className="mt-12 grid gap-6 md:grid-cols-3">
        {recipes.slice(0, 3).map((r, i) => (
          <Link key={r.id} to={`/recipes/${r.slug}`} className={cn('group block', i === 1 && 'md:mt-12')}>
            <div className="overflow-hidden rounded-[28px]">
              <img src={r.image} alt="" loading="lazy" className="img-zoom aspect-[4/3] w-full object-cover" />
            </div>
            <div className="mt-5 flex items-center gap-4 text-[12.5px] font-semibold text-muted">
              <span className="inline-flex items-center gap-1.5"><Clock className="size-3.5" />{t('recipes.minutes', { count: r.minutes })}</span>
              <span className="inline-flex items-center gap-1.5"><PackageCheck className="size-3.5" />{t('recipes.ingredientsCount', { count: r.ingredients.length })}</span>
            </div>
            <h3 className="mt-2 font-display text-[30px] font-semibold leading-tight text-forest group-hover:underline group-hover:decoration-1 group-hover:underline-offset-8">{l(r.title)}</h3>
            <p className="mt-2 line-clamp-2 text-[14.5px] leading-relaxed text-muted">{l(r.summary)}</p>
          </Link>
        ))}
      </div>
    </section>
  );
}

function FeaturedBrands() {
  const { t, l } = useI18n();
  const { brands, active } = useCatalog();
  const featured = brands.filter((b) => b.featured);
  const styles = ['font-display text-[30px] font-semibold italic', 'text-[17px] font-extrabold uppercase tracking-[0.28em]', 'font-display text-[32px] font-medium', 'text-[19px] font-light uppercase tracking-[0.2em]', 'font-display text-[28px] font-semibold uppercase tracking-[0.08em]', 'text-[20px] font-bold tracking-tight'];
  return (
    <section className="border-y border-line bg-white py-20">
      <div className="container-page">
        <SectionHeading align="center" eyebrow={t('home.brands.eyebrow')} title={t('home.brands.title')} />
        <div className="mt-12 grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
          {featured.map((b, i) => (
            <Link key={b.id} to={`/shop?brand=${b.slug}`} className="group flex min-h-36 flex-col items-center justify-center rounded-[24px] border border-line bg-cream px-4 py-6 text-center transition-colors hover:border-forest hover:bg-sage-50">
              <span className={cn('leading-none text-forest', styles[i % styles.length])}>{b.name}</span>
              <span className="mt-3 text-[12px] text-muted">{l(b.origin)} · {t('catalog.productsCount', { count: active.filter((p) => p.brandId === b.id).length })}</span>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}

export default function HomePage() {
  const { t } = useI18n();
  useTitle(t('brand.tagline'));
  return (
    <>
      <Hero />
      <ShopByCategory />
      <SeasonalSection />
      <BestSellers />
      <OurStory />
      <WeeklyOffers />
      <RecipesTeaser />
      <FeaturedBrands />
      <NewsletterSection />
    </>
  );
}

