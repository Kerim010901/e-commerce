import { Check, CircleX } from 'lucide-react';
import type { Order, OrderStatus, PaymentStatus } from '@/types';
import { useI18n } from '@/i18n';
import { useData } from '@/context/DataContext';
import { ORDER_FLOW } from '@/services/order.service';
import { slotLabel } from '@/features/delivery';
import { cn } from '@/utils/misc';
import { Badge } from '@/components/ui/Display';

export function StatusBadge({ status }: { status: OrderStatus }) {
  const { t } = useI18n();
  const tone = status === 'delivered' ? 'success' : status === 'cancelled' ? 'danger' : status === 'pending' ? 'orange' : status === 'shipped' ? 'forest' : 'sage';
  return <Badge tone={tone}>{t(`status.${status}`)}</Badge>;
}

export function PaymentBadge({ status }: { status: PaymentStatus }) {
  const { t } = useI18n();
  const tone = status === 'paid' ? 'success' : status === 'refunded' ? 'muted' : status === 'awaiting' ? 'orange' : 'sage';
  return <Badge tone={tone}>{t(`paymentStatus.${status}`)}</Badge>;
}

/** Vertical/horizontal tracking timeline built from the order's status history. */
export function OrderTimeline({ order }: { order: Order }) {
  const { t, date } = useI18n();
  if (order.status === 'cancelled') {
    return (
      <p className="flex items-center gap-3 rounded-2xl bg-danger/10 p-4 text-[14px] font-semibold text-danger">
        <CircleX className="size-5" /> {t('track.cancelled', { date: date(order.history[order.history.length - 1].at, 'dateTime') })}
      </p>
    );
  }
  const reached = ORDER_FLOW.indexOf(order.status);
  return (
    <ol className="grid gap-0 sm:grid-cols-5">
      {ORDER_FLOW.map((s, i) => {
        const at = order.history.find((h) => h.status === s)?.at;
        const done = i <= reached;
        return (
          <li key={s} className="relative flex gap-4 pb-6 sm:flex-col sm:gap-3 sm:pb-0 sm:pr-3">
            {i < ORDER_FLOW.length - 1 && (
              <span className={cn('absolute left-[15px] top-8 h-[calc(100%-2rem)] w-0.5 sm:left-8 sm:top-[15px] sm:h-0.5 sm:w-[calc(100%-2rem)]', i < reached ? 'bg-forest' : 'bg-line')} aria-hidden />
            )}
            <span className={cn('relative z-10 flex size-8 shrink-0 items-center justify-center rounded-full border-2', done ? 'border-forest bg-forest text-cream' : 'border-line bg-white text-muted')}>
              {done ? <Check className="size-4" /> : <span className="size-2 rounded-full bg-line" />}
            </span>
            <span>
              <span className={cn('block text-[14px] font-semibold', done ? 'text-forest' : 'text-muted')}>{t(`status.${s}`)}</span>
              <span className="text-[12px] text-muted">{at ? date(at, 'dateTime') : '—'}</span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}

export function OrderSummaryBlock({ order }: { order: Order }) {
  const { t, l, money, date, unit } = useI18n();
  const db = useData();
  const slot = db.settings.slots.find((s) => s.id === order.delivery.slotId);
  const zone = db.settings.zones.find((z) => z.id === order.address.zoneId);
  const courier = db.users.find((u) => u.id === order.delivery.courierId);
  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
      <div className="rounded-[24px] bg-white p-6">
        <ul className="divide-y divide-line">
          {order.items.map((i) => (
            <li key={i.productId} className="flex items-center gap-4 py-3">
              <img src={i.image} alt="" className="size-14 rounded-xl object-cover" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-[14.5px] font-semibold">{l(i.name)}</p>
                <p className="text-[12.5px] text-muted">{unit(i.unit, i.unitSize)} · {i.quantity} × {money(i.unitPrice)}</p>
              </div>
              <p className="font-semibold">{money(i.unitPrice * i.quantity)}</p>
            </li>
          ))}
        </ul>
        <dl className="mt-4 space-y-2 border-t border-line pt-4 text-[14px]">
          <div className="flex justify-between"><dt className="text-muted">{t('cart.subtotal')}</dt><dd>{money(order.subtotal)}</dd></div>
          {order.couponDiscount > 0 && <div className="flex justify-between text-orange-700"><dt>{t('cart.couponDiscount')} ({order.couponCode})</dt><dd>−{money(order.couponDiscount)}</dd></div>}
          {order.pointsDiscount > 0 && <div className="flex justify-between text-orange-700"><dt>{t('checkout.pointsDiscount', { points: order.pointsRedeemed })}</dt><dd>−{money(order.pointsDiscount)}</dd></div>}
          <div className="flex justify-between"><dt className="text-muted">{t('cart.delivery')}</dt><dd>{order.deliveryFee === 0 ? t('cart.free') : money(order.deliveryFee)}</dd></div>
          <div className="flex justify-between border-t border-line pt-3 text-[16px] font-bold text-forest"><dt>{t('cart.total')}</dt><dd>{money(order.total)}</dd></div>
        </dl>
      </div>
      <div className="space-y-4 text-[14px]">
        <div className="rounded-[24px] bg-white p-5">
          <p className="eyebrow mb-2 text-muted">{t('checkout.deliveryTime')}</p>
          <p className="font-semibold">{date(order.delivery.date)}{slot && `, ${slotLabel(slot)}`}</p>
          <p className="mt-1 text-muted">{l(zone?.name)}, {order.address.district}, {order.address.street} {order.address.house}{order.address.apartment ? `, ${order.address.apartment}` : ''}</p>
          {order.address.note && <p className="mt-1 text-[13px] text-muted">“{order.address.note}”</p>}
          {courier && <p className="mt-2 text-[13px]">{t('track.courier')}: <span className="font-semibold">{courier.name}</span></p>}
        </div>
        <div className="rounded-[24px] bg-white p-5">
          <p className="eyebrow mb-2 text-muted">{t('checkout.payment')}</p>
          <p className="font-semibold">{t(`payment.${order.payment.method}`)}{order.payment.cardLast4 && ` · ${order.payment.cardBrand} •••• ${order.payment.cardLast4}`}</p>
          <div className="mt-2"><PaymentBadge status={order.payment.status} /></div>
        </div>
        <div className="rounded-[24px] bg-white p-5">
          <p className="eyebrow mb-2 text-muted">{t('checkout.substitutionTitle')}</p>
          <p>{t(`substitution.${order.substitution}`)}</p>
          {order.notes && <p className="mt-2 text-[13px] text-muted">“{order.notes}”</p>}
        </div>
      </div>
    </div>
  );
}
