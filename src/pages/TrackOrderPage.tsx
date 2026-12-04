import { useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { PackageSearch } from 'lucide-react';
import type { Order } from '@/types';
import { useI18n } from '@/i18n';
import { useData } from '@/context/DataContext';
import { useAuth } from '@/context/AuthContext';
import { useTitle } from '@/hooks';
import { orderService } from '@/services/order.service';
import { hasErrors, rules, validate, type Errors } from '@/utils/validation';
import { PageHeader } from '@/components/ui/Display';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Form';
import { OrderSummaryBlock, OrderTimeline, StatusBadge } from '@/components/order/OrderParts';

export default function TrackOrderPage() {
  const { t, date, money } = useI18n();
  const db = useData();
  const { user } = useAuth();
  const [params] = useSearchParams();
  useTitle(t('nav.track'));
  const [form, setForm] = useState({ number: params.get('number') ?? '', phone: '' });
  const [errors, setErrors] = useState<Errors<typeof form>>({});
  const [result, setResult] = useState<Order | null | undefined>(undefined);
  const [busy, setBusy] = useState(false);
  const live = result ? db.orders.find((o) => o.id === result.id) ?? result : result;
  const mine = user ? db.orders.filter((o) => o.userId === user.id && o.status !== 'delivered' && o.status !== 'cancelled') : [];

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const errs = validate(form, { number: [rules.required], phone: [rules.required, rules.phone] });
    setErrors(errs);
    if (hasErrors(errs)) return;
    setBusy(true);
    setResult(await orderService.trackOrder(form.number, form.phone));
    setBusy(false);
  };

  return (
    <>
      <PageHeader crumbs={[{ label: t('nav.track') }]} title={t('track.title')} text={t('track.text')} />
      <div className="container-page py-12 lg:py-16">
        <div className="grid gap-8 lg:grid-cols-[400px_1fr]">
          <div className="space-y-6">
            <form onSubmit={submit} noValidate className="space-y-4 rounded-[28px] bg-white p-6 sm:p-8">
              <Input label={t('track.number')} value={form.number} onChange={(e) => setForm({ ...form, number: e.target.value })} error={errors.number} placeholder="FR-10350" required />
              <Input label={t('track.phone')} value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} error={errors.phone} type="tel" placeholder="+993 6X XX-XX-XX" required />
              <Button type="submit" className="w-full" loading={busy} icon={<PackageSearch className="size-4" />}>{t('track.submit')}</Button>
            </form>
            {mine.length > 0 && (
              <div className="rounded-[28px] bg-white p-6">
                <p className="eyebrow mb-3 text-muted">{t('track.yourActive')}</p>
                <ul className="space-y-2">
                  {mine.map((o) => (
                    <li key={o.id}>
                      <Link to={`/account/orders/${o.id}`} className="flex items-center justify-between rounded-2xl p-3 hover:bg-sand">
                        <span><span className="block font-semibold">{o.number}</span><span className="text-[12.5px] text-muted">{date(o.createdAt)} · {money(o.total)}</span></span>
                        <StatusBadge status={o.status} />
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
          <div>
            {live === undefined && (
              <div className="flex h-full min-h-64 flex-col items-center justify-center rounded-[28px] border border-dashed border-line p-10 text-center text-muted">
                <PackageSearch className="mb-4 size-10 text-sage" />
                {t('track.hint')}
              </div>
            )}
            {live === null && <p role="alert" className="rounded-[28px] bg-danger/10 p-8 text-center font-semibold text-danger">{t('track.notFound')}</p>}
            {live && (
              <div className="space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-[28px] bg-forest p-6 text-cream">
                  <div>
                    <p className="text-[13px] text-cream/70">{t('track.order')}</p>
                    <p className="font-display text-[34px] font-semibold leading-none">{live.number}</p>
                  </div>
                  <StatusBadge status={live.status} />
                </div>
                <div className="rounded-[28px] bg-white p-6 sm:p-8"><OrderTimeline order={live} /></div>
                <OrderSummaryBlock order={live} />
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
