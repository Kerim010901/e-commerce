import { useParams } from 'react-router-dom';
import { CheckCircle2, Clock3, Sparkles } from 'lucide-react';
import { useI18n } from '@/i18n';
import { useData } from '@/context/DataContext';
import { useAuth } from '@/context/AuthContext';
import { useTitle } from '@/hooks';
import { ButtonLink } from '@/components/ui/Button';
import { OrderSummaryBlock, OrderTimeline } from '@/components/order/OrderParts';
import { RECENT_ORDERS_KEY } from './CheckoutPage';
import NotFoundPage from './NotFoundPage';

export default function OrderConfirmationPage() {
  const { id } = useParams();
  const { t } = useI18n();
  const db = useData();
  const { user, isStaff } = useAuth();
  useTitle(t('confirmation.title'));
  const order = db.orders.find((o) => o.id === id);
  let recent: string[] = [];
  try {
    recent = JSON.parse(sessionStorage.getItem(RECENT_ORDERS_KEY) ?? '[]');
  } catch {
    recent = [];
  }
  // Order details are only shown to the buyer (same session or account) or staff.
  const allowed = order && (recent.includes(order.id) || (user && order.userId === user.id) || isStaff);
  if (!order || !allowed) return <NotFoundPage />;

  return (
    <div className="container-page pb-24 pt-10">
      <div className="mx-auto max-w-3xl text-center">
        <span className="mx-auto flex size-16 items-center justify-center rounded-full bg-success/10 text-success"><CheckCircle2 className="size-8" /></span>
        <p className="eyebrow mt-6 text-sage-700">{t('confirmation.eyebrow', { number: order.number })}</p>
        <h1 className="mt-3 font-display text-[44px] font-semibold leading-[1] text-forest sm:text-[56px]">{t('confirmation.title')}</h1>
        <p className="mx-auto mt-4 max-w-xl text-[15.5px] leading-relaxed text-muted">{t('confirmation.text', { name: order.customer.name.split(' ')[0] })}</p>
        {order.payment.method === 'online_card' && (
          <p className="mx-auto mt-6 flex max-w-xl items-start gap-3 rounded-2xl bg-orange-50 p-4 text-left text-[13.5px] text-orange-700">
            <Clock3 className="mt-0.5 size-4 shrink-0" /> {t('confirmation.paymentPending', { reference: order.payment.reference ?? '' })}
          </p>
        )}
        {order.userId && order.pointsEarned > 0 && (
          <p className="mt-4 inline-flex items-center gap-2 rounded-full bg-sage-100 px-4 py-2 text-[13px] font-semibold text-sage-700">
            <Sparkles className="size-4" /> {t('confirmation.points', { points: order.pointsEarned })}
          </p>
        )}
      </div>
      <div className="mx-auto mt-12 max-w-5xl space-y-8">
        <div className="rounded-[24px] bg-white p-6 sm:p-8"><OrderTimeline order={order} /></div>
        <OrderSummaryBlock order={order} />
        <div className="flex flex-wrap justify-center gap-3">
          <ButtonLink to={`/track?number=${order.number}`}>{t('confirmation.track')}</ButtonLink>
          <ButtonLink to="/shop" variant="outline">{t('cart.continue')}</ButtonLink>
          {!user && <ButtonLink to="/register" variant="ghost">{t('confirmation.createAccount')}</ButtonLink>}
        </div>
      </div>
    </div>
  );
}
