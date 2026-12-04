import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { CalendarClock, ChefHat, Leaf, ListPlus, MapPin, PackageX, Refrigerator, Repeat2, ShieldCheck, ShoppingBag, Star, Truck } from 'lucide-react';
import { useI18n } from '@/i18n';
import { useData } from '@/context/DataContext';
import { useAuth } from '@/context/AuthContext';
import { useCart } from '@/context/CartContext';
import { useToast } from '@/context/ToastContext';
import { useCatalog } from '@/hooks/useCatalog';
import { useClickOutside, useTitle } from '@/hooks';
import { finalPrice, isOnSale, relatedProducts, stockState, substitutesFor } from '@/features/catalog';
import { recipes } from '@/data/recipes';
import { catalogService } from '@/services/catalog.service';
import { accountService } from '@/services/account.service';
import { addDays, pricePerBaseUnit } from '@/utils/format';
import { cn } from '@/utils/misc';
import { rules, validate, hasErrors, type Errors } from '@/utils/validation';
import { Badge, Breadcrumbs, Price, QuantityStepper, Segmented, Stars } from '@/components/ui/Display';
import { Button } from '@/components/ui/Button';
import { Input, Textarea } from '@/components/ui/Form';
import { ProductCard } from '@/components/product/ProductCard';
import { WishlistButton, useAddToCart } from '@/components/product/ProductActions';
import NotFoundPage from './NotFoundPage';

function AddToListMenu({ productId, quantity }: { productId: string; quantity: number }) {
  const { t } = useI18n();
  const { user } = useAuth();
  const db = useData();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useClickOutside(ref, () => setOpen(false), open);
  const lists = user ? db.shoppingLists.filter((l) => l.userId === user.id) : [];

  const onClick = () => {
    if (!user) {
      toast.info(t('lists.signInRequired'));
      navigate(`/login?next=${encodeURIComponent(location.pathname)}`);
      return;
    }
    setOpen((o) => !o);
  };
  const add = async (listId: string, name: string) => {
    await accountService.addToList(listId, user!.id, productId, quantity);
    setOpen(false);
    toast.success(t('lists.added', { list: name }), { label: t('lists.view'), to: '/account/lists' });
  };
  const createAndAdd = async () => {
    const list = await accountService.saveList({ userId: user!.id, name: t('lists.defaultName'), items: [{ productId, quantity }], frequency: 'weekly' });
    setOpen(false);
    toast.success(t('lists.added', { list: list.name }), { label: t('lists.view'), to: '/account/lists' });
  };

  return (
    <div ref={ref} className="relative">
      <button type="button" onClick={onClick} className="inline-flex items-center gap-2 text-[13.5px] font-semibold text-forest hover:underline" aria-expanded={open}>
        <ListPlus className="size-4" /> {t('lists.addToList')}
      </button>
      {open && (
        <div className="animate-pop absolute left-0 top-[calc(100%+8px)] z-30 w-64 overflow-hidden rounded-2xl border border-line bg-white py-1.5 shadow-lift">
          {lists.map((l) => (
            <button key={l.id} type="button" onClick={() => add(l.id, l.name)} className="flex w-full items-center justify-between px-4 py-2.5 text-left text-[14px] hover:bg-sand">
              <span className="truncate">{l.name}</span>
              <span className="text-[12px] text-muted">{l.items.length}</span>
            </button>
          ))}
          <button type="button" onClick={createAndAdd} className="w-full border-t border-line px-4 py-2.5 text-left text-[14px] font-semibold text-forest hover:bg-sand">
            + {t('lists.newList')}
          </button>
        </div>
      )}
    </div>
  );
}

function Reviews({ productId, rating, reviewCount }: { productId: string; rating: number; reviewCount: number }) {
  const { t, date, num } = useI18n();
  const db = useData();
  const { user } = useAuth();
  const toast = useToast();
  const reviews = db.reviews.filter((r) => r.productId === productId && r.status === 'published');
  const [form, setForm] = useState({ author: user?.name ?? '', comment: '' });
  const [stars, setStars] = useState(5);
  const [errors, setErrors] = useState<Errors<typeof form>>({});
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const errs = validate(form, { author: [rules.required], comment: [rules.required, rules.minLength(10)] });
    setErrors(errs);
    if (hasErrors(errs)) return;
    setBusy(true);
    await catalogService.submitReview({ productId, userId: user?.id, author: form.author.trim(), rating: stars, comment: form.comment.trim() });
    setBusy(false);
    setForm({ author: user?.name ?? '', comment: '' });
    setStars(5);
    toast.success(t('reviews.thanks'));
  };

  return (
    <div className="grid gap-12 lg:grid-cols-[320px_1fr]">
      <div>
        <p className="font-display text-[64px] font-semibold leading-none text-forest">{num(rating, 1)}</p>
        <Stars value={rating} size={18} className="mt-2" />
        <p className="mt-2 text-[13.5px] text-muted">{t('reviews.basedOn', { count: reviewCount })}</p>
        <form onSubmit={submit} noValidate className="mt-8 space-y-4 rounded-[24px] bg-white p-6">
          <p className="font-display text-2xl font-semibold text-forest">{t('reviews.write')}</p>
          <div>
            <p className="mb-1.5 text-[13px] font-semibold">{t('reviews.yourRating')}</p>
            <div className="flex gap-1" role="radiogroup" aria-label={t('reviews.yourRating')}>
              {[1, 2, 3, 4, 5].map((i) => (
                <button key={i} type="button" role="radio" aria-checked={stars === i} aria-label={`${i}`} onClick={() => setStars(i)} className="p-0.5">
                  <Star className={cn('size-7 transition-colors', i <= stars ? 'text-orange' : 'text-line')} fill="currentColor" strokeWidth={0} />
                </button>
              ))}
            </div>
          </div>
          <Input label={t('reviews.name')} value={form.author} onChange={(e) => setForm({ ...form, author: e.target.value })} error={errors.author} required />
          <Textarea label={t('reviews.comment')} value={form.comment} onChange={(e) => setForm({ ...form, comment: e.target.value })} error={errors.comment} required />
          <Button type="submit" loading={busy} className="w-full">{t('reviews.submit')}</Button>
          <p className="text-[12px] text-muted">{t('reviews.moderation')}</p>
        </form>
      </div>
      <div>
        {reviews.length === 0 ? (
          <p className="rounded-[24px] border border-dashed border-line p-10 text-center text-muted">{t('reviews.none')}</p>
        ) : (
          <ul className="divide-y divide-line">
            {reviews.map((r) => (
              <li key={r.id} className="py-6 first:pt-0">
                <div className="flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <span className="flex size-10 items-center justify-center rounded-full bg-sage-100 text-[13px] font-bold text-sage-700">{r.author.slice(0, 1)}</span>
                    <div>
                      <p className="text-[14.5px] font-semibold">{r.author}</p>
                      <p className="text-[12px] text-muted">{date(r.createdAt)}</p>
                    </div>
                  </div>
                  <Stars value={r.rating} />
                </div>
                <p className="mt-3 text-[15px] leading-relaxed text-charcoal">{r.comment}</p>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

export default function ProductPage() {
  const { slug } = useParams();
  const { t, l, unit, money, date, num } = useI18n();
  const db = useData();
  const cart = useCart();
  const { active, brandById, categoryById } = useCatalog();
  const product = db.products.find((p) => p.slug === slug && p.status === 'active');
  const [qty, setQty] = useState(1);
  const [tab, setTab] = useState<'description' | 'nutrition' | 'reviews'>('description');
  const [image, setImage] = useState(0);
  const addToCart = useAddToCart();
  const location = useLocation();
  useTitle(product ? l(product.name) : undefined);

  useEffect(() => {
    setQty(1);
    setImage(0);
    setTab('description');
  }, [slug]);
  useEffect(() => {
    if (location.hash === '#substitutes') setTimeout(() => document.getElementById('substitutes')?.scrollIntoView({ behavior: 'smooth' }), 50);
  }, [location.hash, slug]);

  const subs = useMemo(() => (product ? substitutesFor(product, active) : []), [product, active]);
  const related = useMemo(() => (product ? relatedProducts(product, active) : []), [product, active]);
  if (!product) return <NotFoundPage />;

  const brand = brandById.get(product.brandId);
  const category = categoryById.get(product.categoryId);
  const state = stockState(product);
  const inCart = cart.quantityOf(product.id);
  const maxAddable = Math.max(0, product.stock - inCart);
  const per = pricePerBaseUnit(finalPrice(product), product.unit, product.unitSize);
  const today = new Date();
  const packed = addDays(today, -Math.min(1, Math.floor(product.shelfLifeDays / 10)));
  const bestBefore = addDays(packed, product.shelfLifeDays);
  const usedIn = recipes.filter((r) => r.ingredients.some((i) => i.productId === product.id));

  return (
    <div className="pb-24">
      <div className="container-page pt-6">
        <Breadcrumbs items={[{ label: l(category?.name), to: `/category/${category?.slug}` }, { label: l(product.name) }]} />
      </div>

      <section className="container-page mt-6 grid gap-10 lg:grid-cols-2 lg:gap-16">
        <div className="lg:sticky lg:top-36 lg:self-start">
          <div className="relative overflow-hidden rounded-[32px] bg-sand">
            <img src={product.images[image] ?? product.images[0]} alt={l(product.name)} className={cn('aspect-[4/5] w-full object-cover', state === 'out' && 'grayscale-[30%]')} />
            <div className="absolute left-5 top-5 flex flex-col gap-2">
              {isOnSale(product) && <Badge tone="orange" className="px-3 py-1 text-[13px]">−{product.discountPercent}%</Badge>}
              {product.tags.map((tag) => <Badge key={tag} tone="cream">{t(`tags.${tag}`)}</Badge>)}
            </div>
          </div>
          {product.images.length > 1 && (
            <div className="mt-4 flex gap-3">
              {product.images.map((src, i) => (
                <button key={src + i} type="button" onClick={() => setImage(i)} className={cn('overflow-hidden rounded-2xl border-2', i === image ? 'border-forest' : 'border-transparent')} aria-label={`${i + 1}`}>
                  <img src={src} alt="" className="size-20 object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        <div>
          <Link to={`/shop?brand=${brand?.slug}`} className="eyebrow text-sage-700 hover:underline">{brand?.name}</Link>
          <h1 className="mt-3 font-display text-[44px] font-semibold leading-[1] text-forest sm:text-[56px]">{l(product.name)}</h1>
          <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-[13.5px]">
            <button type="button" onClick={() => { setTab('reviews'); document.getElementById('details')?.scrollIntoView({ behavior: 'smooth' }); }} className="inline-flex items-center gap-2 hover:underline">
              <Stars value={product.rating} /> <span className="font-semibold">{num(product.rating, 1)}</span>
              <span className="text-muted">({t('reviews.count', { count: product.reviewCount })})</span>
            </button>
            <span className="text-muted">SKU {product.sku}</span>
          </div>

          <div className="mt-8 flex flex-wrap items-end gap-x-4 gap-y-2">
            <Price price={finalPrice(product)} original={isOnSale(product) ? product.price : undefined} size="xl" />
            <span className="pb-0.5 text-[14px] text-muted">/ {unit(product.unit, product.unitSize)}</span>
            {per && <span className="pb-0.5 text-[13px] text-muted">({money(per.value)} / {unit(per.unit, 1)})</span>}
          </div>
          {isOnSale(product) && <p className="mt-2 text-[13.5px] font-semibold text-orange-700">{t('product.youSave', { amount: money(product.price - finalPrice(product)) })}</p>}

          <p className={cn('mt-5 inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-[13px] font-semibold', state === 'in' ? 'bg-success/10 text-success' : state === 'low' ? 'bg-orange-50 text-orange-700' : 'bg-danger/10 text-danger')}>
            <span className={cn('size-2 rounded-full', state === 'in' ? 'bg-success' : state === 'low' ? 'bg-orange' : 'bg-danger')} />
            {state === 'in' ? t('stock.in') : state === 'low' ? t('stock.lowCount', { count: product.stock }) : t('stock.out')}
          </p>

          <p className="mt-6 text-[16px] leading-relaxed text-charcoal">{l(product.description)}</p>

          {state === 'out' ? (
            <div className="mt-8 rounded-[24px] border border-orange/40 bg-orange-50 p-6">
              <p className="flex items-center gap-2 font-semibold text-orange-700"><PackageX className="size-5" /> {t('product.unavailableTitle')}</p>
              <p className="mt-2 text-[14px] text-muted">{t('product.unavailableText')}</p>
              <a href="#substitutes" onClick={(e) => { e.preventDefault(); document.getElementById('substitutes')?.scrollIntoView({ behavior: 'smooth' }); }} className="mt-4 inline-flex items-center gap-2 text-[14px] font-bold text-forest hover:underline">
                <Repeat2 className="size-4" /> {t('product.seeSubstitutes')}
              </a>
            </div>
          ) : (
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <QuantityStepper value={Math.min(qty, Math.max(1, maxAddable))} min={1} max={Math.max(1, maxAddable)} onChange={setQty} label={t('cart.quantity')} />
              <Button size="lg" className="min-w-52 flex-1 sm:flex-none" disabled={maxAddable === 0} onClick={() => { if (addToCart(product, qty) > 0) setQty(1); }} icon={<ShoppingBag className="size-[18px]" />}>
                {maxAddable === 0 ? t('product.allInCart') : `${t('product.addToCart')} · ${money(finalPrice(product) * Math.min(qty, Math.max(1, maxAddable)))}`}
              </Button>
              <WishlistButton product={product} variant="inline" />
            </div>
          )}
          {inCart > 0 && <p className="mt-3 text-[13px] text-muted">{t('product.inCart', { count: inCart })} · <button type="button" onClick={cart.openDrawer} className="font-semibold text-forest hover:underline">{t('cart.view')}</button></p>}
          <div className="mt-5"><AddToListMenu productId={product.id} quantity={qty} /></div>

          <div className="mt-8 grid gap-3 sm:grid-cols-2">
            <div className="rounded-[22px] bg-white p-5">
              <p className="flex items-center gap-2 text-[13px] font-bold text-forest"><CalendarClock className="size-4 text-sage-700" /> {t('product.freshness')}</p>
              <dl className="mt-3 space-y-1.5 text-[13.5px]">
                <div className="flex justify-between gap-2"><dt className="text-muted">{t('product.packed')}</dt><dd className="font-semibold">{date(packed)}</dd></div>
                <div className="flex justify-between gap-2"><dt className="text-muted">{t('product.bestBefore')}</dt><dd className="font-semibold">{date(bestBefore)}</dd></div>
                <div className="flex justify-between gap-2"><dt className="text-muted">{t('product.shelfLife')}</dt><dd className="font-semibold">{t('product.days', { count: product.shelfLifeDays })}</dd></div>
              </dl>
            </div>
            <div className="rounded-[22px] bg-white p-5">
              <p className="flex items-center gap-2 text-[13px] font-bold text-forest"><Refrigerator className="size-4 text-sage-700" /> {t('product.storage')}</p>
              <p className="mt-3 text-[13.5px] leading-relaxed text-muted">{l(product.storage ?? category?.storage)}</p>
            </div>
          </div>
          <ul className="mt-6 space-y-3 text-[13.5px] text-muted">
            <li className="flex items-center gap-3"><MapPin className="size-4 text-sage-700" />{t('product.origin')}: <span className="font-semibold text-charcoal">{l(product.origin)}</span></li>
            <li className="flex items-center gap-3"><Truck className="size-4 text-sage-700" />{t('product.deliveryNote', { amount: db.settings.zones[0].freeFrom })}</li>
            <li className="flex items-center gap-3"><ShieldCheck className="size-4 text-sage-700" />{t('product.guarantee')}</li>
          </ul>
        </div>
      </section>

      {subs.length > 0 && (
        <section id="substitutes" className="container-page mt-20 scroll-mt-40">
          <div className={cn('rounded-[32px] p-6 sm:p-10', state === 'out' ? 'bg-orange-50' : 'bg-sage-50')}>
            <p className="eyebrow flex items-center gap-2 text-sage-700"><Repeat2 className="size-4" /> {t('product.substitutesEyebrow')}</p>
            <h2 className="mt-3 font-display text-[34px] font-semibold text-forest">{state === 'out' ? t('product.substitutesTitleOut') : t('product.substitutesTitle')}</h2>
            <div className="mt-8 grid grid-cols-2 gap-x-4 gap-y-8 sm:gap-x-6 md:grid-cols-4">
              {subs.map((p) => <ProductCard key={p.id} product={p} />)}
            </div>
          </div>
        </section>
      )}

      <section id="details" className="container-page mt-20 scroll-mt-40">
        <Segmented
          value={tab}
          onChange={setTab}
          options={[
            { value: 'description', label: t('product.tabs.description') },
            { value: 'nutrition', label: t('product.tabs.nutrition') },
            { value: 'reviews', label: `${t('product.tabs.reviews')} (${product.reviewCount})` },
          ]}
        />
        <div className="mt-10">
          {tab === 'description' && (
            <div className="grid gap-10 lg:grid-cols-2">
              <div className="space-y-4 text-[15.5px] leading-relaxed text-charcoal">
                <p>{l(product.description)}</p>
                <p>{l(brand?.description)} {t('product.brandOrigin', { origin: l(brand?.origin) })}</p>
                <p className="flex items-center gap-2 text-muted"><Leaf className="size-4 text-sage-700" /> {l(category?.description)}</p>
              </div>
              {usedIn.length > 0 && (
                <div className="rounded-[24px] bg-white p-6">
                  <p className="flex items-center gap-2 font-semibold text-forest"><ChefHat className="size-5 text-sage-700" /> {t('product.usedIn')}</p>
                  <ul className="mt-4 space-y-3">
                    {usedIn.map((r) => (
                      <li key={r.id}>
                        <Link to={`/recipes/${r.slug}`} className="flex items-center gap-4 rounded-2xl p-2 hover:bg-sand">
                          <img src={r.image} alt="" className="size-16 rounded-xl object-cover" loading="lazy" />
                          <span className="font-display text-[20px] font-semibold text-forest">{l(r.title)}</span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
          {tab === 'nutrition' && (
            product.nutrition ? (
              <div className="max-w-xl overflow-hidden rounded-[24px] border border-line bg-white">
                <p className="border-b border-line px-6 py-4 text-[13px] font-semibold text-muted">{t('product.per100')}</p>
                <dl className="divide-y divide-line text-[15px]">
                  {([['kcal', t('product.energy'), 'kcal'], ['protein', t('product.protein'), 'g'], ['fat', t('product.fat'), 'g'], ['carbs', t('product.carbs'), 'g']] as const).map(([k, label, u]) => (
                    <div key={k} className="flex justify-between px-6 py-3.5"><dt>{label}</dt><dd className="font-semibold tabular-nums">{num(product.nutrition![k], k === 'kcal' ? 0 : 1)} {u === 'g' ? unit('g', 0).replace(/^0\s/, '') : u}</dd></div>
                  ))}
                </dl>
              </div>
            ) : (
              <p className="text-muted">{t('product.noNutrition')}</p>
            )
          )}
          {tab === 'reviews' && <Reviews productId={product.id} rating={product.rating} reviewCount={product.reviewCount} />}
        </div>
      </section>

      {related.length > 0 && (
        <section className="container-page mt-24">
          <h2 className="font-display text-[36px] font-semibold text-forest">{t('product.related')}</h2>
          <div className="mt-8 grid grid-cols-2 gap-x-4 gap-y-9 sm:gap-x-6 md:grid-cols-4">
            {related.map((p) => <ProductCard key={p.id} product={p} />)}
          </div>
        </section>
      )}
    </div>
  );
}
