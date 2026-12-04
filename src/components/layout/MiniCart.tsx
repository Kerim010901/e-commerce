import { Link } from 'react-router-dom';
import { ShoppingBag, Trash2, Truck } from 'lucide-react';
import { useCart } from '@/context/CartContext';
import { useI18n } from '@/i18n';
import { Drawer } from '@/components/ui/Overlay';
import { ButtonLink } from '@/components/ui/Button';
import { QuantityStepper } from '@/components/ui/Display';
import { useData } from '@/context/DataContext';

export function FreeDeliveryProgress({ subtotal, compact }: { subtotal: number; compact?: boolean }) {
  const { t, money } = useI18n();
  const { settings } = useData();
  const threshold = settings.zones[0].freeFrom;
  const remaining = Math.max(0, threshold - subtotal);
  const pct = Math.min(100, (subtotal / threshold) * 100);
  return (
    <div className={compact ? '' : 'rounded-2xl bg-sage-50 p-4'}>
      <p className="flex items-center gap-2 text-[13px] text-charcoal">
        <Truck className="size-4 shrink-0 text-sage-700" aria-hidden />
        {remaining > 0 ? (
          <span>{t('cart.freeDeliveryRemaining', { amount: money(remaining) })}</span>
        ) : (
          <span className="font-semibold text-success">{t('cart.freeDeliveryUnlocked')}</span>
        )}
      </p>
      <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-sage-100" role="progressbar" aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100}>
        <div className="h-full rounded-full bg-sage-700 transition-[width] duration-500" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

export default function MiniCart() {
  const cart = useCart();
  const { t, l, money, unit } = useI18n();
  return (
    <Drawer
      open={cart.drawerOpen}
      onClose={cart.closeDrawer}
      title={t('cart.drawerTitle', { count: cart.count })}
      footer={
        cart.priced.length > 0 && (
          <div className="space-y-3">
            <div className="flex items-baseline justify-between text-[15px]">
              <span className="text-muted">{t('cart.subtotal')}</span>
              <span className="text-xl font-bold text-forest">{money(cart.totals.subtotal)}</span>
            </div>
            {cart.totals.savings > 0 && <p className="text-right text-[12.5px] font-semibold text-orange-700">{t('cart.youSave', { amount: money(cart.totals.savings) })}</p>}
            <div className="grid grid-cols-2 gap-2.5">
              <ButtonLink to="/cart" variant="outline" onClick={cart.closeDrawer}>{t('cart.view')}</ButtonLink>
              <ButtonLink to="/checkout" variant="primary" onClick={cart.closeDrawer}>{t('cart.checkout')}</ButtonLink>
            </div>
          </div>
        )
      }
    >
      {cart.priced.length === 0 ? (
        <div className="flex h-full flex-col items-center justify-center px-8 text-center">
          <span className="mb-5 flex size-16 items-center justify-center rounded-full bg-sage-100 text-sage-700"><ShoppingBag className="size-7" /></span>
          <p className="font-display text-2xl font-semibold text-forest">{t('cart.emptyTitle')}</p>
          <p className="mt-2 text-sm text-muted">{t('cart.emptyText')}</p>
          <ButtonLink to="/shop" className="mt-6" onClick={cart.closeDrawer}>{t('common.startShopping')}</ButtonLink>
        </div>
      ) : (
        <div className="px-5 py-4 sm:px-6">
          <FreeDeliveryProgress subtotal={cart.totals.subtotal} />
          <ul className="mt-4 divide-y divide-line">
            {cart.priced.map((line) => (
              <li key={line.product.id} className="flex gap-3.5 py-4">
                <Link to={`/product/${line.product.slug}`} onClick={cart.closeDrawer} className="shrink-0">
                  <img src={line.product.images[0]} alt="" className="size-20 rounded-2xl object-cover" />
                </Link>
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <Link to={`/product/${line.product.slug}`} onClick={cart.closeDrawer} className="line-clamp-2 text-[14px] font-semibold leading-snug hover:underline">
                      {l(line.product.name)}
                    </Link>
                    <button type="button" onClick={() => cart.remove(line.product.id)} className="rounded-full p-1.5 text-muted hover:bg-sand hover:text-danger" aria-label={t('cart.remove')}>
                      <Trash2 className="size-4" />
                    </button>
                  </div>
                  <p className="text-[12.5px] text-muted">{unit(line.product.unit, line.product.unitSize)} · {money(line.unitPrice)}</p>
                  {!line.available && <p className="mt-1 text-[12px] font-semibold text-danger">{t('cart.notEnoughStock', { count: line.product.stock })}</p>}
                  <div className="mt-2 flex items-center justify-between">
                    <QuantityStepper size="sm" value={line.quantity} max={line.product.stock} onChange={(v) => cart.setQuantity(line.product.id, v)} label={t('cart.quantityFor', { name: l(line.product.name) })} />
                    <span className="text-[15px] font-bold text-forest">{money(line.lineTotal)}</span>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </Drawer>
  );
}
