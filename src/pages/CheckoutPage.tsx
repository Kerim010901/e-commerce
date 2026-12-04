import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { Banknote, CreditCard, Lock, MapPin, Phone, Repeat2, Sparkles, Trash, Wallet } from 'lucide-react';
import type { PaymentMethod, SubstitutionPreference } from '@/types';
import { useI18n } from '@/i18n';
import { useData } from '@/context/DataContext';
import { useAuth } from '@/context/AuthContext';
import { useCart } from '@/context/CartContext';
import { useToast } from '@/context/ToastContext';
import { useNow, useTitle } from '@/hooks';
import { computeTotals } from '@/features/pricing';
import { deliveryDays, slotLabel } from '@/features/delivery';
import { orderService } from '@/services/order.service';
import { accountService } from '@/services/account.service';
import { ApiError } from '@/services/http';
import { addDays, toISODate } from '@/utils/format';
import { cn } from '@/utils/misc';
import { cardBrand, hasErrors, rules, validate, type Errors } from '@/utils/validation';
import { Breadcrumbs } from '@/components/ui/Display';
import { Button } from '@/components/ui/Button';
import { Checkbox, ChoiceCard, Input, Select, Textarea } from '@/components/ui/Form';
import { CouponForm } from './CartPage';

export const RECENT_ORDERS_KEY = 'fresora.recentOrders';

function Step({ n, title, children }: { n: number; title: string; children: ReactNode }) {
  return (
    <section className="rounded-[28px] bg-white p-6 sm:p-8">
      <h2 className="flex items-center gap-3 font-display text-[28px] font-semibold text-forest">
        <span className="flex size-9 items-center justify-center rounded-full bg-forest font-sans text-[14px] font-bold text-cream">{n}</span>
        {title}
      </h2>
      <div className="mt-6">{children}</div>
    </section>
  );
}

const emptyForm = {
  name: '', phone: '', email: '',
  zoneId: 'ashgabat', district: '', street: '', house: '', apartment: '', note: '',
  cardName: '', cardNumber: '', cardExpiry: '', cardCvc: '', notes: '',
};
type FormState = typeof emptyForm;

export default function CheckoutPage() {
  const { t, tx, l, money, date, unit } = useI18n();
  const db = useData();
  const { user } = useAuth();
  const cart = useCart();
  const toast = useToast();
  const navigate = useNavigate();
  const now = useNow();
  useTitle(t('checkout.title'));

  const savedAddresses = user?.addresses ?? [];
  const [addressId, setAddressId] = useState<string>(() => savedAddresses.find((a) => a.isDefault)?.id ?? savedAddresses[0]?.id ?? 'new');
  const [form, setForm] = useState<FormState>(() => ({ ...emptyForm, name: user?.name ?? '', phone: user?.phone ?? '', email: user?.email ?? '' }));
  const [saveAddress, setSaveAddress] = useState(true);
  const [errors, setErrors] = useState<Errors<FormState>>({});
  const [payment, setPayment] = useState<PaymentMethod>('cash');
  const [substitution, setSubstitution] = useState<SubstitutionPreference>('similar');
  const [usePoints, setUsePoints] = useState(false);
  const [date_, setDate] = useState('');
  const [slotId, setSlotId] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [placed, setPlaced] = useState(false);

  const update = (k: keyof FormState, value: string) => {
    setForm((f) => ({ ...f, [k]: value }));
    setErrors((er) => (er[k] ? { ...er, [k]: undefined } : er));
  };
  const set = (k: keyof FormState) => (e: { target: { value: string } }) => update(k, e.target.value);
  const selectedAddress = savedAddresses.find((a) => a.id === addressId);
  const zoneId = selectedAddress?.zoneId ?? form.zoneId;
  const zone = db.settings.zones.find((z) => z.id === zoneId && z.active) ?? db.settings.zones[0];
  const days = useMemo(() => deliveryDays(db.settings, zone, db.orders, now), [db.settings, zone, db.orders, now]);

  useEffect(() => {
    const day = days.find((d) => d.date === date_);
    if (!day || !day.available) {
      const first = days.find((d) => d.available);
      setDate(first?.date ?? '');
      setSlotId(first?.slots.find((s) => s.available)?.slot.id ?? '');
    } else if (!day.slots.find((s) => s.slot.id === slotId)?.available) {
      setSlotId(day.slots.find((s) => s.available)?.slot.id ?? '');
    }
  }, [days, date_, slotId]);

  const points = usePoints && user ? user.loyaltyPoints : 0;
  const totals = useMemo(() => computeTotals({ lines: cart.priced, coupon: cart.coupon, zone, points, settings: db.settings }), [cart.priced, cart.coupon, zone, points, db.settings]);

  if (cart.priced.length === 0 && !placed) return <Navigate to="/cart" replace />;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const schema: Partial<Record<keyof FormState, typeof rules.required[]>> = {
      name: [rules.required, rules.minLength(2)],
      phone: [rules.required, rules.phone],
      email: [rules.email],
    };
    if (addressId === 'new') Object.assign(schema, { district: [rules.required], street: [rules.required], house: [rules.required] });
    if (payment === 'online_card') Object.assign(schema, { cardName: [rules.required], cardNumber: [rules.required, rules.card], cardExpiry: [rules.required, rules.expiry], cardCvc: [rules.required, rules.cvc] });
    const errs = validate(form, schema);
    setErrors(errs);
    if (hasErrors(errs)) {
      toast.error(t('checkout.fixErrors'));
      setTimeout(() => document.querySelector('[aria-invalid="true"]')?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 30);
      return;
    }
    if (!date_ || !slotId) return toast.error(t('checkout.chooseSlot'));
    if (cart.priced.some((l) => !l.available)) return toast.error(t('cart.stockWarning'));

    const address = selectedAddress
      ? { zoneId: selectedAddress.zoneId, district: selectedAddress.district, street: selectedAddress.street, house: selectedAddress.house, apartment: selectedAddress.apartment, note: selectedAddress.note }
      : { zoneId: form.zoneId, district: form.district.trim(), street: form.street.trim(), house: form.house.trim(), apartment: form.apartment.trim() || undefined, note: form.note.trim() || undefined };
    setSubmitting(true);
    try {
      const digits = form.cardNumber.replace(/\D/g, '');
      const order = await orderService.placeOrder({
        userId: user?.id,
        customer: { name: form.name.trim(), phone: form.phone.trim(), email: form.email.trim() || undefined },
        lines: cart.lines,
        couponCode: cart.coupon?.code,
        points: totals.pointsUsed,
        address,
        delivery: { date: date_, slotId },
        // Only non-sensitive card metadata leaves this form; the PAN/CVC go to the bank gateway.
        payment: payment === 'online_card' ? { method: payment, cardBrand: cardBrand(digits), cardLast4: digits.slice(-4) } : { method: payment },
        substitution,
        notes: form.notes.trim() || undefined,
      });
      if (user && addressId === 'new' && saveAddress) {
        await accountService.saveAddress(user.id, { ...address, label: t('addresses.home') });
      }
      try {
        const recent = JSON.parse(sessionStorage.getItem(RECENT_ORDERS_KEY) ?? '[]') as string[];
        sessionStorage.setItem(RECENT_ORDERS_KEY, JSON.stringify([order.id, ...recent].slice(0, 10)));
      } catch {
        /* session storage unavailable */
      }
      setPlaced(true);
      cart.clear();
      toast.success(t('checkout.placed', { number: order.number }));
      navigate(`/order/${order.id}`, { replace: true });
    } catch (err) {
      toast.error(tx(err instanceof ApiError ? err.key : 'errors.generic'));
    } finally {
      setSubmitting(false);
    }
  };

  const formatCard = (v: string) => v.replace(/\D/g, '').slice(0, 19).replace(/(.{4})/g, '$1 ').trim();
  const formatExpiry = (v: string) => {
    const d = v.replace(/\D/g, '').slice(0, 4);
    return d.length > 2 ? `${d.slice(0, 2)}/${d.slice(2)}` : d;
  };
  const todayIso = toISODate(now);
  const tomorrowIso = toISODate(addDays(now, 1));

  return (
    <div className="pb-24">
      <div className="container-page pt-6">
        <Breadcrumbs items={[{ label: t('nav.cart'), to: '/cart' }, { label: t('checkout.title') }]} />
        <h1 className="mt-6 font-display text-[48px] font-semibold leading-none text-forest sm:text-[60px]">{t('checkout.title')}</h1>
        {!user && (
          <p className="mt-5 flex flex-wrap items-center gap-2 rounded-2xl bg-orange-50 px-5 py-4 text-[14px]">
            <Sparkles className="size-4 text-orange-700" /> {t('checkout.guestHint')}{' '}
            <Link to="/login?next=/checkout" className="font-bold text-forest underline">{t('nav.signIn')}</Link>
          </p>
        )}
      </div>

      <form onSubmit={submit} noValidate className="container-page mt-8 grid gap-8 lg:grid-cols-[1fr_420px]">
        <div className="space-y-6">
          <Step n={1} title={t('checkout.contact')}>
            <div className="grid gap-4 sm:grid-cols-2">
              <Input label={t('common.fullName')} value={form.name} onChange={set('name')} error={errors.name} required autoComplete="name" />
              <Input label={t('common.phone')} value={form.phone} onChange={set('phone')} error={errors.phone} required type="tel" placeholder="+993 6X XX-XX-XX" autoComplete="tel" />
              <Input label={t('common.email')} value={form.email} onChange={set('email')} error={errors.email} type="email" hint={t('checkout.emailHint')} autoComplete="email" wrapperClassName="sm:col-span-2" />
            </div>
          </Step>

          <Step n={2} title={t('checkout.address')}>
            {savedAddresses.length > 0 && (
              <div className="mb-5 grid gap-3 sm:grid-cols-2">
                {savedAddresses.map((a) => (
                  <ChoiceCard key={a.id} name="address" value={a.id} checked={addressId === a.id} onChange={setAddressId} icon={<MapPin className="size-4" />}
                    title={a.label} description={`${l(db.settings.zones.find((z) => z.id === a.zoneId)?.name)}, ${a.district}, ${a.street} ${a.house}${a.apartment ? `, ${a.apartment}` : ''}`} />
                ))}
                <ChoiceCard name="address" value="new" checked={addressId === 'new'} onChange={setAddressId} title={t('checkout.newAddress')} description={t('checkout.newAddressText')} />
              </div>
            )}
            {addressId === 'new' && (
              <div className="grid gap-4 sm:grid-cols-2">
                <Select label={t('addresses.zone')} value={form.zoneId} onChange={set('zoneId')} options={db.settings.zones.filter((z) => z.active).map((z) => ({ value: z.id, label: `${l(z.name)} — ${money(z.fee)}` }))} required />
                <Input label={t('addresses.district')} value={form.district} onChange={set('district')} error={errors.district} required placeholder={t('addresses.districtPlaceholder')} />
                <Input label={t('addresses.street')} value={form.street} onChange={set('street')} error={errors.street} required autoComplete="address-line1" />
                <div className="grid grid-cols-2 gap-4">
                  <Input label={t('addresses.house')} value={form.house} onChange={set('house')} error={errors.house} required />
                  <Input label={t('addresses.apartment')} value={form.apartment} onChange={set('apartment')} />
                </div>
                <Input label={t('addresses.note')} value={form.note} onChange={set('note')} wrapperClassName="sm:col-span-2" placeholder={t('addresses.notePlaceholder')} />
                {user && <Checkbox checked={saveAddress} onChange={(e) => setSaveAddress(e.target.checked)} label={t('checkout.saveAddress')} className="sm:col-span-2" />}
              </div>
            )}
          </Step>

          <Step n={3} title={t('checkout.deliveryTime')}>
            <p className="mb-4 text-[13.5px] text-muted">{t('checkout.zoneInfo', { zone: l(zone.name), fee: money(zone.fee), free: money(zone.freeFrom) })}{!zone.sameDay && ` ${t('checkout.noSameDay')}`}</p>
            <div className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1 pb-1" role="radiogroup" aria-label={t('checkout.date')}>
              {days.map((d) => (
                <button key={d.date} type="button" role="radio" aria-checked={date_ === d.date} disabled={!d.available} onClick={() => setDate(d.date)}
                  className={cn('flex w-[88px] shrink-0 flex-col items-center rounded-2xl border px-2 py-3 text-center transition-colors disabled:cursor-not-allowed disabled:opacity-40', date_ === d.date ? 'border-forest bg-forest text-cream' : 'border-line bg-white hover:border-forest/40')}>
                  <span className="text-[11.5px] font-semibold uppercase tracking-wide opacity-80">{d.date === todayIso ? t('delivery.today') : d.date === tomorrowIso ? t('delivery.tomorrow') : date(d.date, 'weekdayDay').split(',')[0]}</span>
                  <span className="mt-1 font-display text-[22px] font-semibold leading-none">{date(d.date, 'dayMonth')}</span>
                </button>
              ))}
            </div>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {days.find((d) => d.date === date_)?.slots.map((s) => (
                <ChoiceCard key={s.slot.id} name="slot" value={s.slot.id} checked={slotId === s.slot.id} onChange={setSlotId} disabled={!s.available}
                  title={slotLabel(s.slot)}
                  description={!s.available ? (s.reason === 'full' ? t('checkout.slotFull') : t('checkout.slotPassed')) : s.remaining <= 3 ? t('checkout.slotsLeft', { count: s.remaining }) : t('checkout.slotAvailable')} />
              ))}
            </div>
            {!days.some((d) => d.available) && <p className="mt-3 text-sm text-danger">{t('delivery.noSlots')}</p>}
          </Step>

          <Step n={4} title={t('checkout.payment')}>
            <div className="grid gap-3">
              <ChoiceCard name="payment" value="cash" checked={payment === 'cash'} onChange={(v) => setPayment(v as PaymentMethod)} icon={<Banknote className="size-4" />} title={t('payment.cash')} description={t('payment.cashText')} />
              <ChoiceCard name="payment" value="card_on_delivery" checked={payment === 'card_on_delivery'} onChange={(v) => setPayment(v as PaymentMethod)} icon={<Wallet className="size-4" />} title={t('payment.card_on_delivery')} description={t('payment.cardOnDeliveryText')} />
              <ChoiceCard name="payment" value="online_card" checked={payment === 'online_card'} onChange={(v) => setPayment(v as PaymentMethod)} icon={<CreditCard className="size-4" />} title={t('payment.online_card')} description={t('payment.onlineText')} />
            </div>
            {payment === 'online_card' && (
              <div className="mt-5 rounded-2xl border border-line bg-cream p-5">
                <div className="grid gap-4 sm:grid-cols-2">
                  <Input label={t('payment.cardName')} value={form.cardName} onChange={set('cardName')} error={errors.cardName} required autoComplete="cc-name" wrapperClassName="sm:col-span-2" />
                  <Input label={t('payment.cardNumber')} value={form.cardNumber} onChange={(e) => update('cardNumber', formatCard(e.target.value))} error={errors.cardNumber} required inputMode="numeric" autoComplete="cc-number" placeholder="0000 0000 0000 0000" wrapperClassName="sm:col-span-2" />
                  <Input label={t('payment.expiry')} value={form.cardExpiry} onChange={(e) => update('cardExpiry', formatExpiry(e.target.value))} error={errors.cardExpiry} required inputMode="numeric" autoComplete="cc-exp" placeholder="MM/YY" />
                  <Input label="CVC" value={form.cardCvc} onChange={(e) => update('cardCvc', e.target.value.replace(/\D/g, '').slice(0, 4))} error={errors.cardCvc} required inputMode="numeric" autoComplete="cc-csc" type="password" />
                </div>
                <p className="mt-4 flex items-start gap-2 text-[12.5px] leading-relaxed text-muted"><Lock className="mt-0.5 size-3.5 shrink-0" /> {t('payment.secureNote')}</p>
              </div>
            )}
          </Step>

          <Step n={5} title={t('checkout.preferences')}>
            <p className="mb-3 text-[13.5px] font-semibold">{t('checkout.substitutionTitle')}</p>
            <div className="grid gap-3 sm:grid-cols-3">
              <ChoiceCard name="sub" value="similar" checked={substitution === 'similar'} onChange={(v) => setSubstitution(v as SubstitutionPreference)} icon={<Repeat2 className="size-4" />} title={t('substitution.similar')} />
              <ChoiceCard name="sub" value="call" checked={substitution === 'call'} onChange={(v) => setSubstitution(v as SubstitutionPreference)} icon={<Phone className="size-4" />} title={t('substitution.call')} />
              <ChoiceCard name="sub" value="remove" checked={substitution === 'remove'} onChange={(v) => setSubstitution(v as SubstitutionPreference)} icon={<Trash className="size-4" />} title={t('substitution.remove')} />
            </div>
            <Textarea label={t('checkout.notes')} value={form.notes} onChange={set('notes')} rows={3} wrapperClassName="mt-5" placeholder={t('checkout.notesPlaceholder')} />
          </Step>
        </div>

        <aside className="lg:sticky lg:top-36 lg:self-start">
          <div className="rounded-[28px] bg-white p-6 sm:p-7">
            <h2 className="font-display text-[28px] font-semibold text-forest">{t('cart.summary')}</h2>
            <ul className="mt-5 max-h-64 space-y-3 overflow-y-auto pr-1">
              {cart.priced.map((x) => (
                <li key={x.product.id} className="flex items-center gap-3">
                  <span className="relative shrink-0">
                    <img src={x.product.images[0]} alt="" className="size-14 rounded-xl object-cover" />
                    <span className="absolute -right-1.5 -top-1.5 flex size-5 items-center justify-center rounded-full bg-forest text-[11px] font-bold text-cream">{x.quantity}</span>
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13.5px] font-semibold">{l(x.product.name)}</span>
                    <span className="text-[12px] text-muted">{unit(x.product.unit, x.product.unitSize)}</span>
                  </span>
                  <span className="text-[13.5px] font-semibold">{money(x.lineTotal)}</span>
                </li>
              ))}
            </ul>
            <div className="mt-5 border-t border-line pt-5"><CouponForm /></div>
            {user && user.loyaltyPoints > 0 && (
              <div className="mt-4 rounded-2xl bg-orange-50 p-4">
                <Checkbox checked={usePoints} onChange={(e) => setUsePoints(e.target.checked)}
                  label={<span className="font-semibold">{t('checkout.usePoints', { points: Math.min(user.loyaltyPoints, totals.maxPoints || user.loyaltyPoints) })}</span>}
                  description={t('checkout.pointsBalance', { points: user.loyaltyPoints, max: db.settings.loyalty.maxRedeemPercent })} />
              </div>
            )}
            <dl className="mt-5 space-y-2.5 text-[14px]">
              <div className="flex justify-between"><dt className="text-muted">{t('cart.subtotal')}</dt><dd className="font-semibold">{money(totals.subtotal)}</dd></div>
              {totals.savings > 0 && <div className="flex justify-between text-orange-700"><dt>{t('cart.productSavings')}</dt><dd>−{money(totals.savings)}</dd></div>}
              {totals.couponDiscount > 0 && <div className="flex justify-between text-orange-700"><dt>{t('cart.couponDiscount')}</dt><dd>−{money(totals.couponDiscount)}</dd></div>}
              {totals.pointsDiscount > 0 && <div className="flex justify-between text-orange-700"><dt>{t('checkout.pointsDiscount', { points: totals.pointsUsed })}</dt><dd>−{money(totals.pointsDiscount)}</dd></div>}
              <div className="flex justify-between"><dt className="text-muted">{t('cart.delivery')} · {l(zone.name)}</dt><dd className="font-semibold">{totals.deliveryFee === 0 ? t('cart.free') : money(totals.deliveryFee)}</dd></div>
              <div className="flex items-baseline justify-between border-t border-line pt-4"><dt className="font-semibold">{t('cart.total')}</dt><dd className="text-[26px] font-bold text-forest">{money(totals.total)}</dd></div>
            </dl>
            {user && <p className="mt-2 text-right text-[12.5px] font-semibold text-sage-700">{t('checkout.earnPoints', { points: Math.floor(totals.total * db.settings.loyalty.pointsPerTmt) })}</p>}
            <Button type="submit" size="lg" className="mt-6 w-full" loading={submitting}>
              {t('checkout.placeOrder')} · {money(totals.total)}
            </Button>
            <p className="mt-3 text-center text-[12px] leading-relaxed text-muted">{payment === 'online_card' ? t('checkout.onlineNote') : t('checkout.payOnDelivery')}</p>
          </div>
        </aside>
      </form>
    </div>
  );
}
