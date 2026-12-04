import { useMemo, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Heart, ShoppingBag, Tag, Trash2, TriangleAlert, X } from 'lucide-react';
import { useI18n } from '@/i18n';
import { useCart } from '@/context/CartContext';
import { useWishlist } from '@/context/WishlistContext';
import { useToast } from '@/context/ToastContext';
import { useCatalog } from '@/hooks/useCatalog';
import { useTitle } from '@/hooks';
import type { FieldError } from '@/utils/validation';
import { Breadcrumbs, EmptyState, QuantityStepper } from '@/components/ui/Display';
import { Button, ButtonLink } from '@/components/ui/Button';
import { ProductRail } from '@/components/product/ProductCard';
import { FreeDeliveryProgress } from '@/components/layout/MiniCart';

export function CouponForm() {
  const { t, tx, l } = useI18n();
  const cart = useCart();
  const toast = useToast();
  const [code, setCode] = useState('');
  const [error, setError] = useState<FieldError | null>(null);
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!code.trim()) return setError({ key: 'validation.required' });
    const err = cart.applyCoupon(code);
    setError(err);
    if (!err) {
      toast.success(t('coupon.applied', { code: code.trim().toUpperCase() }));
      setCode('');
    }
  };
  if (cart.coupon) {
    return (
      <div className="flex items-center justify-between gap-3 rounded-2xl bg-sage-50 px-4 py-3">
        <span className="flex min-w-0 items-center gap-2 text-[13.5px]">
          <Tag className="size-4 shrink-0 text-sage-700" />
          <span className="font-mono font-bold text-forest">{cart.coupon.code}</span>
          <span className="truncate text-muted">{l(cart.coupon.description)}</span>
        </span>
        <button type="button" onClick={cart.removeCoupon} className="rounded-full p-1 text-muted hover:text-danger" aria-label={t('coupon.remove')}>
          <X className="size-4" />
        </button>
      </div>
    );
  }
  return (
    <form onSubmit={submit} noValidate>
      <label htmlFor="coupon" className="text-[13px] font-semibold">{t('coupon.label')}</label>
      <div className="mt-1.5 flex gap-2">
        <input id="coupon" value={code} onChange={(e) => setCode(e.target.value)} placeholder="FRESH10" aria-invalid={!!error} className="h-11 min-w-0 flex-1 rounded-xl border border-line bg-white px-4 font-mono text-[14px] uppercase outline-none focus:border-forest" />
        <Button type="submit" variant="soft">{t('common.apply')}</Button>
      </div>
      {(error || cart.couponError) && <p role="alert" className="mt-1.5 text-[12.5px] font-medium text-danger">{tx((error ?? cart.couponError)!.key, (error ?? cart.couponError)!.params)}</p>}
    </form>
  );
}

export default function CartPage() {
  const { t, l, money, unit, plural } = useI18n();
  const cart = useCart();
  const wishlist = useWishlist();
  const toast = useToast();
  const { active } = useCatalog();
  useTitle(t('nav.cart'));
  const { totals } = cart;
  const unavailable = cart.priced.filter((l) => !l.available);

  const suggestions = useMemo(() => {
    const inCart = new Set(cart.lines.map((x) => x.productId));
    const cats = new Set(cart.priced.map((x) => x.product.categoryId));
    return active.filter((p) => !inCart.has(p.id) && p.stock > 0 && (cats.size === 0 || cats.has(p.categoryId))).sort((a, b) => b.soldCount - a.soldCount).slice(0, 8);
  }, [active, cart.lines, cart.priced]);

  const saveForLater = (id: string, name: string) => {
    if (!wishlist.has(id)) wishlist.toggle(id);
    cart.remove(id);
    toast.info(t('cart.movedToWishlist', { name }));
  };

  return (
    <div className="pb-24">
      <div className="container-page pt-6">
        <Breadcrumbs items={[{ label: t('nav.cart') }]} />
        <h1 className="mt-6 font-display text-[48px] font-semibold leading-none text-forest sm:text-[60px]">{t('cart.title')}</h1>
        {cart.count > 0 && <p className="mt-3 text-muted">{plural('cart.items', cart.count)}</p>}
      </div>

      {cart.priced.length === 0 ? (
        <div className="container-page mt-10">
          <EmptyState icon={<ShoppingBag className="size-7" />} title={t('cart.emptyTitle')} text={t('cart.emptyText')} action={<><ButtonLink to="/shop">{t('common.startShopping')}</ButtonLink><ButtonLink to="/recipes" variant="outline">{t('nav.recipes')}</ButtonLink></>} />
        </div>
      ) : (
        <div className="container-page mt-10 grid gap-10 lg:grid-cols-[1fr_400px]">
          <section aria-label={t('cart.title')}>
            <FreeDeliveryProgress subtotal={totals.subtotal} />
            {unavailable.length > 0 && (
              <p className="mt-4 flex items-start gap-2 rounded-2xl bg-danger/10 p-4 text-[13.5px] text-danger">
                <TriangleAlert className="mt-0.5 size-4 shrink-0" /> {t('cart.stockWarning')}
              </p>
            )}
            <ul className="mt-6 divide-y divide-line border-y border-line">
              {cart.priced.map((line) => (
                <li key={line.product.id} className="grid grid-cols-[88px_1fr] gap-4 py-6 sm:grid-cols-[112px_1fr]">
                  <Link to={`/product/${line.product.slug}`}>
                    <img src={line.product.images[0]} alt="" className="aspect-[4/5] w-full rounded-2xl object-cover" />
                  </Link>
                  <div className="flex min-w-0 flex-col gap-3 sm:flex-row sm:justify-between">
                    <div className="min-w-0">
                      <Link to={`/product/${line.product.slug}`} className="text-[16px] font-semibold leading-snug hover:underline">{l(line.product.name)}</Link>
                      <p className="mt-1 text-[13px] text-muted">{unit(line.product.unit, line.product.unitSize)} · {money(line.unitPrice)}{line.lineSavings > 0 && <span className="ml-2 font-semibold text-orange-700">−{line.product.discountPercent}%</span>}</p>
                      {!line.available && <p className="mt-1 text-[12.5px] font-semibold text-danger">{line.product.stock > 0 ? t('cart.notEnoughStock', { count: line.product.stock }) : t('stock.out')} · <Link to={`/product/${line.product.slug}#substitutes`} className="underline">{t('product.alternatives')}</Link></p>}
                      <div className="mt-3 flex flex-wrap gap-4 text-[12.5px] font-semibold">
                        <button type="button" onClick={() => saveForLater(line.product.id, l(line.product.name))} className="inline-flex items-center gap-1.5 text-forest hover:underline"><Heart className="size-3.5" />{t('cart.saveForLater')}</button>
                        <button type="button" onClick={() => cart.remove(line.product.id)} className="inline-flex items-center gap-1.5 text-muted hover:text-danger"><Trash2 className="size-3.5" />{t('cart.remove')}</button>
                      </div>
                    </div>
                    <div className="flex items-center justify-between gap-4 sm:flex-col sm:items-end">
                      <QuantityStepper size="sm" value={line.quantity} max={Math.max(line.product.stock, line.quantity)} onChange={(v) => cart.setQuantity(line.product.id, v)} label={t('cart.quantityFor', { name: l(line.product.name) })} />
                      <p className="text-[17px] font-bold text-forest">{money(line.lineTotal)}</p>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
            <div className="mt-6 flex flex-wrap justify-between gap-3">
              <ButtonLink to="/shop" variant="ghost">← {t('cart.continue')}</ButtonLink>
              <Button variant="ghost" onClick={() => { cart.clear(); toast.info(t('cart.cleared')); }}>{t('cart.clear')}</Button>
            </div>
          </section>

          <aside className="lg:sticky lg:top-36 lg:self-start">
            <div className="rounded-[28px] bg-white p-6 sm:p-7">
              <h2 className="font-display text-[28px] font-semibold text-forest">{t('cart.summary')}</h2>
              <div className="mt-5"><CouponForm /></div>
              <dl className="mt-6 space-y-3 text-[14.5px]">
                <div className="flex justify-between"><dt className="text-muted">{t('cart.subtotal')}</dt><dd className="font-semibold">{money(totals.subtotal)}</dd></div>
                {totals.savings > 0 && <div className="flex justify-between text-orange-700"><dt>{t('cart.productSavings')}</dt><dd className="font-semibold">−{money(totals.savings)}</dd></div>}
                {totals.couponDiscount > 0 && <div className="flex justify-between text-orange-700"><dt>{t('cart.couponDiscount')}</dt><dd className="font-semibold">−{money(totals.couponDiscount)}</dd></div>}
                <div className="flex justify-between"><dt className="text-muted">{t('cart.delivery')}</dt><dd className="font-semibold">{totals.deliveryFee === 0 ? t('cart.free') : money(totals.deliveryFee)}</dd></div>
                <div className="flex items-baseline justify-between border-t border-line pt-4"><dt className="font-semibold">{t('cart.total')}</dt><dd className="text-2xl font-bold text-forest">{money(totals.total)}</dd></div>
              </dl>
              <p className="mt-2 text-[12px] text-muted">{t('cart.deliveryNote')}</p>
              <ButtonLink to="/checkout" size="lg" className="mt-6 w-full" aria-disabled={unavailable.length > 0} onClick={(e) => { if (unavailable.length) { e.preventDefault(); toast.error(t('cart.stockWarning')); } }}>
                {t('cart.checkout')} <ArrowRight className="size-4" />
              </ButtonLink>
              <p className="mt-4 text-center text-[12px] text-muted">{t('footer.payments')}</p>
            </div>
          </aside>
        </div>
      )}

      {suggestions.length > 0 && (
        <section className="container-page mt-24">
          <ProductRail products={suggestions} header={<h2 className="font-display text-[34px] font-semibold text-forest">{t('cart.suggestions')}</h2>} />
        </section>
      )}
    </div>
  );
}
