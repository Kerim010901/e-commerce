import { useMemo, useState, type FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Bell, CalendarClock, Check, ListChecks, MapPin, Package, Pencil, Plus, RotateCcw, ShoppingBag, Sparkles, Star, Trash2 } from 'lucide-react';
import type { Address, ListFrequency, OrderStatus, ShoppingList } from '@/types';
import { useI18n } from '@/i18n';
import { useAuth } from '@/context/AuthContext';
import { useData } from '@/context/DataContext';
import { useCart } from '@/context/CartContext';
import { useToast } from '@/context/ToastContext';
import { useWishlist } from '@/context/WishlistContext';
import { useCatalog } from '@/hooks/useCatalog';
import { useTitle } from '@/hooks';
import { accountService } from '@/services/account.service';
import { orderService } from '@/services/order.service';
import { ApiError } from '@/services/http';
import { tierInfo, TIERS } from '@/features/loyalty';
import { finalPrice, queryProducts } from '@/features/catalog';
import { addDays, toISODate } from '@/utils/format';
import { cn } from '@/utils/misc';
import { hasErrors, rules, validate, type Errors } from '@/utils/validation';
import { AccountHeading } from '@/layouts/AccountLayout';
import { EmptyState, QuantityStepper, Segmented } from '@/components/ui/Display';
import { Button, ButtonLink } from '@/components/ui/Button';
import { Checkbox, Input, Select } from '@/components/ui/Form';
import { ConfirmDialog, Modal } from '@/components/ui/Overlay';
import { OrderSummaryBlock, OrderTimeline, StatusBadge } from '@/components/order/OrderParts';
import { useNotificationText } from '@/components/order/NotificationText';

function useMe() {
  const { user } = useAuth();
  return user!;
}

/* ───────────────────────── Overview ───────────────────────── */
export function AccountOverview() {
  const { t, money, date, num } = useI18n();
  const user = useMe();
  const db = useData();
  const wishlist = useWishlist();
  useTitle(t('account.title'));
  const orders = db.orders.filter((o) => o.userId === user.id).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const active = orders.find((o) => !['delivered', 'cancelled'].includes(o.status));
  const lists = db.shoppingLists.filter((l) => l.userId === user.id);
  const spent = orders.filter((o) => o.status !== 'cancelled').reduce((s, o) => s + o.total, 0);
  const cards = [
    { icon: Package, label: t('account.orders'), value: num(orders.length), to: '/account/orders' },
    { icon: Sparkles, label: t('loyalty.balance'), value: num(user.loyaltyPoints), to: '/account/loyalty' },
    { icon: ListChecks, label: t('account.lists'), value: num(lists.length), to: '/account/lists' },
    { icon: Star, label: t('nav.wishlist'), value: num(wishlist.ids.length), to: '/wishlist' },
  ];
  const address = user.addresses.find((a) => a.isDefault) ?? user.addresses[0];
  return (
    <>
      <AccountHeading title={t('account.hello', { name: user.name.split(' ')[0] })} text={t('account.overviewText', { amount: money(spent) })} />
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {cards.map(({ icon: Icon, label, value, to }) => (
          <Link key={to} to={to} className="rounded-[24px] bg-white p-5 transition-shadow hover:shadow-soft">
            <Icon className="size-5 text-sage-700" />
            <p className="mt-4 font-display text-[36px] font-semibold leading-none text-forest">{value}</p>
            <p className="mt-1 text-[13px] text-muted">{label}</p>
          </Link>
        ))}
      </div>
      {active && (
        <section className="mt-8 rounded-[28px] bg-white p-6 sm:p-8">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display text-[28px] font-semibold text-forest">{t('account.activeOrder', { number: active.number })}</h2>
            <ButtonLink to={`/account/orders/${active.id}`} variant="outline" size="sm">{t('account.details')}</ButtonLink>
          </div>
          <OrderTimeline order={active} />
        </section>
      )}
      <div className="mt-8 grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <section className="rounded-[28px] bg-white p-6">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-display text-[26px] font-semibold text-forest">{t('account.recentOrders')}</h2>
            <Link to="/account/orders" className="text-[13px] font-semibold text-forest hover:underline">{t('common.viewAll')}</Link>
          </div>
          {orders.length === 0 ? <p className="text-muted">{t('account.noOrders')}</p> : (
            <ul className="divide-y divide-line">
              {orders.slice(0, 4).map((o) => (
                <li key={o.id}>
                  <Link to={`/account/orders/${o.id}`} className="flex items-center justify-between gap-3 py-3 hover:opacity-80">
                    <span><span className="block font-semibold">{o.number}</span><span className="text-[12.5px] text-muted">{date(o.createdAt)} · {money(o.total)}</span></span>
                    <StatusBadge status={o.status} />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
        <section className="rounded-[28px] bg-white p-6">
          <h2 className="font-display text-[26px] font-semibold text-forest">{t('account.defaultAddress')}</h2>
          {address ? (
            <p className="mt-4 flex gap-3 text-[14.5px]"><MapPin className="mt-0.5 size-4 shrink-0 text-sage-700" />{address.district}, {address.street} {address.house}{address.apartment ? `, ${address.apartment}` : ''}</p>
          ) : <p className="mt-4 text-muted">{t('addresses.empty')}</p>}
          <ButtonLink to="/account/addresses" variant="soft" size="sm" className="mt-5">{t('addresses.manage')}</ButtonLink>
        </section>
      </div>
    </>
  );
}

/* ───────────────────────── Profile ───────────────────────── */
export function ProfilePage() {
  const { t, tx } = useI18n();
  const user = useMe();
  const toast = useToast();
  useTitle(t('account.profile'));
  const [form, setForm] = useState({ name: user.name, email: user.email, phone: user.phone });
  const [optIn, setOptIn] = useState(user.marketingOptIn);
  const [errors, setErrors] = useState<Errors<typeof form>>({});
  const [pw, setPw] = useState({ current: '', next: '', confirm: '' });
  const [pwErrors, setPwErrors] = useState<Errors<typeof pw>>({});
  const [busy, setBusy] = useState(false);

  const save = async (e: FormEvent) => {
    e.preventDefault();
    const errs = validate(form, { name: [rules.required, rules.minLength(2)], email: [rules.required, rules.email], phone: [rules.required, rules.phone] });
    setErrors(errs);
    if (hasErrors(errs)) return;
    setBusy(true);
    try {
      await accountService.updateProfile(user.id, { ...form, marketingOptIn: optIn });
      toast.success(t('profile.saved'));
    } catch (err) {
      toast.error(tx(err instanceof ApiError ? err.key : 'errors.generic'));
    } finally {
      setBusy(false);
    }
  };
  const changePw = async (e: FormEvent) => {
    e.preventDefault();
    const errs = validate(pw, { current: [rules.required], next: [rules.required, rules.minLength(6)], confirm: [rules.required, rules.matches('next')] });
    setPwErrors(errs);
    if (hasErrors(errs)) return;
    try {
      await accountService.changePassword(user.id, pw.current, pw.next);
      setPw({ current: '', next: '', confirm: '' });
      toast.success(t('profile.passwordChanged'));
    } catch (err) {
      setPwErrors({ current: { key: (err instanceof ApiError ? err.key : 'errors.generic') as never } });
    }
  };
  return (
    <>
      <AccountHeading title={t('account.profile')} text={t('profile.text')} />
      <div className="grid gap-6 xl:grid-cols-2">
        <form onSubmit={save} noValidate className="space-y-4 rounded-[28px] bg-white p-6 sm:p-8">
          <h2 className="font-display text-[26px] font-semibold text-forest">{t('profile.personal')}</h2>
          <Input label={t('common.fullName')} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} error={errors.name} required />
          <Input label={t('common.email')} type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} error={errors.email} required />
          <Input label={t('common.phone')} type="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} error={errors.phone} required />
          <Checkbox checked={optIn} onChange={(e) => setOptIn(e.target.checked)} label={t('auth.optIn')} />
          <Button type="submit" loading={busy}>{t('common.save')}</Button>
        </form>
        <form onSubmit={changePw} noValidate className="space-y-4 rounded-[28px] bg-white p-6 sm:p-8">
          <h2 className="font-display text-[26px] font-semibold text-forest">{t('profile.password')}</h2>
          <Input label={t('profile.currentPassword')} type="password" value={pw.current} onChange={(e) => setPw({ ...pw, current: e.target.value })} error={pwErrors.current} autoComplete="current-password" required />
          <Input label={t('profile.newPassword')} type="password" value={pw.next} onChange={(e) => setPw({ ...pw, next: e.target.value })} error={pwErrors.next} autoComplete="new-password" required />
          <Input label={t('auth.confirmPassword')} type="password" value={pw.confirm} onChange={(e) => setPw({ ...pw, confirm: e.target.value })} error={pwErrors.confirm} autoComplete="new-password" required />
          <Button type="submit" variant="outline">{t('profile.updatePassword')}</Button>
        </form>
      </div>
    </>
  );
}

/* ───────────────────────── Addresses ───────────────────────── */
const blankAddress = { label: '', zoneId: 'ashgabat', district: '', street: '', house: '', apartment: '', note: '' };

export function AddressesPage() {
  const { t, l } = useI18n();
  const user = useMe();
  const db = useData();
  const toast = useToast();
  useTitle(t('account.addresses'));
  const [editing, setEditing] = useState<(typeof blankAddress & { id?: string; isDefault?: boolean }) | null>(null);
  const [errors, setErrors] = useState<Errors<typeof blankAddress>>({});
  const [deleting, setDeleting] = useState<Address | null>(null);

  const save = async (e: FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    const { isDefault: _d, id: _i, ...fields } = editing;
    const errs = validate(fields, { label: [rules.required], district: [rules.required], street: [rules.required], house: [rules.required] });
    setErrors(errs);
    if (hasErrors(errs)) return;
    await accountService.saveAddress(user.id, { ...editing, apartment: editing.apartment || undefined, note: editing.note || undefined });
    setEditing(null);
    toast.success(t('addresses.saved'));
  };
  return (
    <>
      <AccountHeading title={t('account.addresses')} text={t('addresses.text')} action={<Button icon={<Plus className="size-4" />} onClick={() => { setErrors({}); setEditing({ ...blankAddress, label: t('addresses.home') }); }}>{t('addresses.add')}</Button>} />
      {user.addresses.length === 0 ? (
        <EmptyState icon={<MapPin className="size-7" />} title={t('addresses.empty')} text={t('addresses.emptyText')} />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {user.addresses.map((a) => (
            <div key={a.id} className={cn('rounded-[24px] border-2 bg-white p-6', a.isDefault ? 'border-forest' : 'border-transparent')}>
              <div className="flex items-start justify-between gap-3">
                <p className="text-[16px] font-bold text-forest">{a.label}</p>
                {a.isDefault && <span className="rounded-full bg-forest px-2.5 py-0.5 text-[11px] font-bold text-cream">{t('addresses.default')}</span>}
              </div>
              <p className="mt-2 text-[14.5px] leading-relaxed">{l(db.settings.zones.find((z) => z.id === a.zoneId)?.name)}, {a.district}<br />{a.street} {a.house}{a.apartment ? `, ${a.apartment}` : ''}</p>
              {a.note && <p className="mt-1 text-[13px] text-muted">{a.note}</p>}
              <div className="mt-5 flex flex-wrap gap-2">
                <Button size="sm" variant="outline" icon={<Pencil className="size-3.5" />} onClick={() => { setErrors({}); setEditing({ ...blankAddress, ...a, apartment: a.apartment ?? '', note: a.note ?? '' }); }}>{t('common.edit')}</Button>
                {!a.isDefault && <Button size="sm" variant="ghost" onClick={async () => { await accountService.setDefaultAddress(user.id, a.id); toast.success(t('addresses.defaultSet')); }}>{t('addresses.makeDefault')}</Button>}
                <Button size="sm" variant="ghost" className="text-danger" icon={<Trash2 className="size-3.5" />} onClick={() => setDeleting(a)}>{t('common.delete')}</Button>
              </div>
            </div>
          ))}
        </div>
      )}
      <Modal open={!!editing} onClose={() => setEditing(null)} title={editing?.id ? t('addresses.edit') : t('addresses.add')} footer={<><Button variant="ghost" onClick={() => setEditing(null)}>{t('common.cancel')}</Button><Button type="submit" form="address-form">{t('common.save')}</Button></>}>
        {editing && (
          <form id="address-form" onSubmit={save} noValidate className="grid gap-4 sm:grid-cols-2">
            <Input label={t('addresses.label')} value={editing.label} onChange={(e) => setEditing({ ...editing, label: e.target.value })} error={errors.label} required />
            <Select label={t('addresses.zone')} value={editing.zoneId} onChange={(e) => setEditing({ ...editing, zoneId: e.target.value })} options={db.settings.zones.filter((z) => z.active).map((z) => ({ value: z.id, label: l(z.name) }))} />
            <Input label={t('addresses.district')} value={editing.district} onChange={(e) => setEditing({ ...editing, district: e.target.value })} error={errors.district} required />
            <Input label={t('addresses.street')} value={editing.street} onChange={(e) => setEditing({ ...editing, street: e.target.value })} error={errors.street} required />
            <Input label={t('addresses.house')} value={editing.house} onChange={(e) => setEditing({ ...editing, house: e.target.value })} error={errors.house} required />
            <Input label={t('addresses.apartment')} value={editing.apartment} onChange={(e) => setEditing({ ...editing, apartment: e.target.value })} />
            <Input label={t('addresses.note')} value={editing.note} onChange={(e) => setEditing({ ...editing, note: e.target.value })} wrapperClassName="sm:col-span-2" />
            <Checkbox checked={!!editing.isDefault} onChange={(e) => setEditing({ ...editing, isDefault: e.target.checked })} label={t('addresses.makeDefault')} className="sm:col-span-2" />
          </form>
        )}
      </Modal>
      <ConfirmDialog open={!!deleting} onClose={() => setDeleting(null)} title={t('addresses.deleteTitle')} message={t('addresses.deleteText')} confirmLabel={t('common.delete')}
        onConfirm={async () => { await accountService.deleteAddress(user.id, deleting!.id); setDeleting(null); toast.info(t('addresses.deleted')); }} />
    </>
  );
}

/* ───────────────────────── Orders ───────────────────────── */
export function OrdersPage() {
  const { t, l, money, date } = useI18n();
  const user = useMe();
  const db = useData();
  useTitle(t('account.orders'));
  const [filter, setFilter] = useState<'all' | 'active' | OrderStatus>('all');
  const orders = db.orders
    .filter((o) => o.userId === user.id)
    .filter((o) => filter === 'all' || (filter === 'active' ? !['delivered', 'cancelled'].includes(o.status) : o.status === filter))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return (
    <>
      <AccountHeading title={t('account.orders')} text={t('orders.text')} />
      <Segmented value={filter} onChange={setFilter} options={[{ value: 'all', label: t('common.all') }, { value: 'active', label: t('orders.active') }, { value: 'delivered', label: t('status.delivered') }, { value: 'cancelled', label: t('status.cancelled') }]} />
      {orders.length === 0 ? (
        <EmptyState className="mt-6" icon={<Package className="size-7" />} title={t('account.noOrders')} action={<ButtonLink to="/shop">{t('common.startShopping')}</ButtonLink>} />
      ) : (
        <ul className="mt-6 space-y-4">
          {orders.map((o) => (
            <li key={o.id} className="rounded-[24px] bg-white p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-[17px] font-bold text-forest">{o.number}</p>
                  <p className="text-[13px] text-muted">{date(o.createdAt, 'dateTime')} · {t('orders.itemsCount', { count: o.items.length })}</p>
                </div>
                <div className="flex items-center gap-4">
                  <StatusBadge status={o.status} />
                  <p className="text-[17px] font-bold">{money(o.total)}</p>
                </div>
              </div>
              <div className="mt-4 flex items-center justify-between gap-3">
                <div className="flex -space-x-3">
                  {o.items.slice(0, 5).map((i) => <img key={i.productId} src={i.image} alt={l(i.name)} title={l(i.name)} className="size-11 rounded-full border-2 border-white object-cover" />)}
                  {o.items.length > 5 && <span className="flex size-11 items-center justify-center rounded-full border-2 border-white bg-sand text-[12px] font-bold">+{o.items.length - 5}</span>}
                </div>
                <ButtonLink to={`/account/orders/${o.id}`} size="sm" variant="outline">{t('account.details')}</ButtonLink>
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

export function OrderDetailPage() {
  const { id } = useParams();
  const { t, tx, date } = useI18n();
  const user = useMe();
  const db = useData();
  const cart = useCart();
  const toast = useToast();
  const [confirmCancel, setConfirmCancel] = useState(false);
  const order = db.orders.find((o) => o.id === id && o.userId === user.id);
  useTitle(order?.number);
  if (!order) return <EmptyState icon={<Package className="size-7" />} title={t('orders.notFound')} action={<ButtonLink to="/account/orders">{t('account.orders')}</ButtonLink>} />;

  const reorder = () => {
    const added = order.items.filter((i) => cart.add(i.productId, i.quantity) > 0).length;
    if (added) toast.success(t('orders.reordered', { count: added }), { label: t('cart.view'), onClick: cart.openDrawer });
    else toast.error(t('orders.reorderNone'));
  };
  return (
    <>
      <AccountHeading
        title={order.number}
        text={t('orders.placedOn', { date: date(order.createdAt, 'dateTime') })}
        action={
          <div className="flex flex-wrap gap-2">
            <Button variant="primary" icon={<RotateCcw className="size-4" />} onClick={reorder}>{t('orders.reorder')}</Button>
            {['pending', 'confirmed'].includes(order.status) && <Button variant="outline" className="text-danger" onClick={() => setConfirmCancel(true)}>{t('orders.cancel')}</Button>}
          </div>
        }
      />
      <div className="space-y-6">
        <div className="rounded-[24px] bg-white p-6 sm:p-8"><OrderTimeline order={order} /></div>
        <OrderSummaryBlock order={order} />
      </div>
      <ConfirmDialog open={confirmCancel} onClose={() => setConfirmCancel(false)} title={t('orders.cancelTitle')} message={t('orders.cancelText')} confirmLabel={t('orders.cancel')}
        onConfirm={async () => {
          try {
            await orderService.cancelByCustomer(order.id, user.id);
            toast.info(t('orders.cancelled'));
          } catch (err) {
            toast.error(tx(err instanceof ApiError ? err.key : 'errors.generic'));
          }
          setConfirmCancel(false);
        }} />
    </>
  );
}

/* ───────────────────────── Smart shopping lists ───────────────────────── */
const FREQ_DAYS: Record<ListFrequency, number> = { none: 0, weekly: 7, biweekly: 14, monthly: 30 };

function ListCard({ list }: { list: ShoppingList }) {
  const { t, l, money, unit, date } = useI18n();
  const cart = useCart();
  const toast = useToast();
  const { productById, active, brands, categories } = useCatalog();
  const [query, setQuery] = useState('');
  const [renaming, setRenaming] = useState(false);
  const [name, setName] = useState(list.name);
  const [confirm, setConfirm] = useState(false);
  const items = list.items.map((i) => ({ ...i, product: productById.get(i.productId) })).filter((i) => i.product);
  const total = items.reduce((s, i) => s + (i.product!.stock > 0 ? finalPrice(i.product!) * i.quantity : 0), 0);
  const results = query.trim().length >= 2 ? queryProducts(active, { q: query }, { brands, categories }).filter((p) => !list.items.some((i) => i.productId === p.id)).slice(0, 5) : [];

  const save = (patch: Partial<ShoppingList>) => accountService.saveList({ ...list, ...patch });
  const addAll = () => {
    const added = items.filter((i) => i.product!.stock > 0 && cart.add(i.productId, i.quantity) > 0).length;
    const skipped = items.length - added;
    if (added) {
      toast.success(t('lists.addedToCart', { count: added }), { label: t('cart.view'), onClick: cart.openDrawer });
      if (list.frequency !== 'none') save({ nextDate: toISODate(addDays(new Date(), FREQ_DAYS[list.frequency])) });
    }
    if (skipped) toast.info(t('recipes.skipped', { count: skipped }));
  };
  return (
    <section className="rounded-[28px] bg-white p-6 sm:p-7">
      <div className="flex flex-wrap items-start justify-between gap-3">
        {renaming ? (
          <form onSubmit={(e) => { e.preventDefault(); if (name.trim()) { save({ name: name.trim() }); setRenaming(false); } }} className="flex gap-2">
            <input value={name} onChange={(e) => setName(e.target.value)} autoFocus aria-label={t('lists.name')} className="h-10 rounded-xl border border-line px-3 text-[15px] outline-none focus:border-forest" />
            <Button type="submit" size="sm">{t('common.save')}</Button>
          </form>
        ) : (
          <h2 className="flex items-center gap-2 font-display text-[28px] font-semibold text-forest">
            {list.name}
            <button type="button" onClick={() => setRenaming(true)} className="rounded-full p-1.5 text-muted hover:bg-sand" aria-label={t('lists.rename')}><Pencil className="size-4" /></button>
          </h2>
        )}
        <div className="flex items-center gap-2">
          <label className="sr-only" htmlFor={`freq-${list.id}`}>{t('lists.frequency')}</label>
          <select id={`freq-${list.id}`} value={list.frequency} onChange={(e) => { const f = e.target.value as ListFrequency; save({ frequency: f, nextDate: f === 'none' ? undefined : toISODate(addDays(new Date(), FREQ_DAYS[f])) }); toast.success(t('lists.frequencySaved')); }}
            className="h-9 rounded-full border border-line bg-white px-3 text-[13px] font-semibold outline-none">
            {(['none', 'weekly', 'biweekly', 'monthly'] as ListFrequency[]).map((f) => <option key={f} value={f}>{t(`lists.freq.${f}`)}</option>)}
          </select>
          <button type="button" onClick={() => setConfirm(true)} className="rounded-full p-2 text-muted hover:bg-sand hover:text-danger" aria-label={t('common.delete')}><Trash2 className="size-4" /></button>
        </div>
      </div>
      {list.nextDate && <p className="mt-2 flex items-center gap-2 text-[13px] text-sage-700"><CalendarClock className="size-4" />{t('lists.nextReminder', { date: date(list.nextDate) })}</p>}
      <ul className="mt-5 divide-y divide-line">
        {items.map(({ product, quantity }) => (
          <li key={product!.id} className="flex items-center gap-3 py-3">
            <img src={product!.images[0]} alt="" className="size-12 rounded-xl object-cover" loading="lazy" />
            <div className="min-w-0 flex-1">
              <Link to={`/product/${product!.slug}`} className="block truncate text-[14.5px] font-semibold hover:underline">{l(product!.name)}</Link>
              <p className="text-[12.5px] text-muted">{unit(product!.unit, product!.unitSize)} · {product!.stock > 0 ? money(finalPrice(product!)) : <span className="text-danger">{t('stock.out')}</span>}</p>
            </div>
            <QuantityStepper size="sm" value={quantity} min={1} max={99} onChange={(v) => save({ items: list.items.map((i) => (i.productId === product!.id ? { ...i, quantity: v } : i)) })} label={t('cart.quantityFor', { name: l(product!.name) })} />
            <button type="button" onClick={() => save({ items: list.items.filter((i) => i.productId !== product!.id) })} className="rounded-full p-2 text-muted hover:text-danger" aria-label={t('common.remove')}><Trash2 className="size-4" /></button>
          </li>
        ))}
        {items.length === 0 && <li className="py-4 text-[14px] text-muted">{t('lists.emptyList')}</li>}
      </ul>
      <div className="relative mt-4">
        <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t('lists.searchToAdd')} aria-label={t('lists.searchToAdd')} className="h-11 w-full rounded-xl border border-line bg-cream px-4 text-[14px] outline-none focus:border-forest" />
        {results.length > 0 && (
          <ul className="absolute inset-x-0 top-[calc(100%+4px)] z-20 overflow-hidden rounded-2xl border border-line bg-white shadow-lift">
            {results.map((p) => (
              <li key={p.id}>
                <button type="button" onClick={() => { save({ items: [...list.items, { productId: p.id, quantity: 1 }] }); setQuery(''); toast.success(t('lists.added', { list: list.name })); }} className="flex w-full items-center gap-3 px-4 py-2.5 text-left hover:bg-sand">
                  <img src={p.images[0]} alt="" className="size-9 rounded-lg object-cover" />
                  <span className="flex-1 text-[14px]">{l(p.name)}</span>
                  <Plus className="size-4 text-forest" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-5">
        <p className="text-[14px] text-muted">{t('lists.estimated')}: <span className="font-bold text-forest">{money(total)}</span></p>
        <Button onClick={addAll} disabled={items.length === 0} icon={<ShoppingBag className="size-4" />}>{t('lists.addAllToCart')}</Button>
      </div>
      <ConfirmDialog open={confirm} onClose={() => setConfirm(false)} title={t('lists.deleteTitle')} message={t('lists.deleteText', { name: list.name })} confirmLabel={t('common.delete')}
        onConfirm={async () => { await accountService.deleteList(list.id, list.userId); setConfirm(false); toast.info(t('lists.deleted')); }} />
    </section>
  );
}

export function ShoppingListsPage() {
  const { t, l } = useI18n();
  const user = useMe();
  const db = useData();
  const toast = useToast();
  const { productById } = useCatalog();
  useTitle(t('account.lists'));
  const lists = db.shoppingLists.filter((x) => x.userId === user.id);
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState('');

  // "Smart" suggestions: products this customer buys repeatedly, not yet on any list.
  const suggestions = useMemo(() => {
    const counts = new Map<string, number>();
    db.orders.filter((o) => o.userId === user.id && o.status !== 'cancelled').forEach((o) => o.items.forEach((i) => counts.set(i.productId, (counts.get(i.productId) ?? 0) + 1)));
    const listed = new Set(lists.flatMap((x) => x.items.map((i) => i.productId)));
    return [...counts.entries()].filter(([id]) => !listed.has(id) && productById.get(id)?.status === 'active').sort((a, b) => b[1] - a[1]).slice(0, 6).map(([id, n]) => ({ product: productById.get(id)!, times: n }));
  }, [db.orders, user.id, lists, productById]);

  const create = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    await accountService.saveList({ userId: user.id, name: name.trim(), items: [], frequency: 'weekly', nextDate: toISODate(addDays(new Date(), 7)) });
    setName('');
    setCreating(false);
    toast.success(t('lists.created'));
  };
  return (
    <>
      <AccountHeading title={t('account.lists')} text={t('lists.text')} action={<Button icon={<Plus className="size-4" />} onClick={() => setCreating(true)}>{t('lists.newList')}</Button>} />
      {creating && (
        <form onSubmit={create} className="mb-6 flex flex-wrap gap-3 rounded-[24px] bg-white p-5">
          <input value={name} onChange={(e) => setName(e.target.value)} autoFocus placeholder={t('lists.name')} aria-label={t('lists.name')} className="h-11 min-w-0 flex-1 rounded-xl border border-line px-4 outline-none focus:border-forest" />
          <Button type="submit">{t('common.create')}</Button>
          <Button variant="ghost" onClick={() => setCreating(false)}>{t('common.cancel')}</Button>
        </form>
      )}
      {suggestions.length > 0 && lists[0] && (
        <section className="mb-6 rounded-[28px] bg-sage-50 p-6">
          <p className="flex items-center gap-2 font-semibold text-forest"><Sparkles className="size-4 text-sage-700" />{t('lists.suggestions')}</p>
          <div className="mt-4 flex flex-wrap gap-2">
            {suggestions.map(({ product, times }) => (
              <button key={product.id} type="button" onClick={async () => { await accountService.addToList(lists[0].id, user.id, product.id, 1); toast.success(t('lists.added', { list: lists[0].name })); }} className="inline-flex items-center gap-2 rounded-full border border-line bg-white py-1.5 pl-1.5 pr-3.5 text-[13px] hover:border-forest">
                <img src={product.images[0]} alt="" className="size-7 rounded-full object-cover" />
                {l(product.name)} <span className="text-muted">×{times}</span> <Plus className="size-3.5" />
              </button>
            ))}
          </div>
          <p className="mt-3 text-[12.5px] text-muted">{t('lists.suggestionsHint', { list: lists[0].name })}</p>
        </section>
      )}
      {lists.length === 0 ? (
        <EmptyState icon={<ListChecks className="size-7" />} title={t('lists.empty')} text={t('lists.emptyText')} />
      ) : (
        <div className="grid gap-6 2xl:grid-cols-2">{lists.map((x) => <ListCard key={x.id} list={x} />)}</div>
      )}
    </>
  );
}

/* ───────────────────────── Loyalty ───────────────────────── */
export function LoyaltyPage() {
  const { t, money, num, date } = useI18n();
  const user = useMe();
  const db = useData();
  useTitle(t('loyalty.title'));
  const entries = db.pointsLedger.filter((e) => e.userId === user.id).sort((a, b) => b.at.localeCompare(a.at));
  const info = tierInfo(entries);
  const { pointValue, pointsPerTmt } = db.settings.loyalty;
  return (
    <>
      <AccountHeading title={t('loyalty.title')} text={t('loyalty.text')} />
      <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr]">
        <section className="relative overflow-hidden rounded-[28px] bg-forest p-7 text-cream sm:p-9">
          <Sparkles className="absolute -right-6 -top-6 size-40 text-cream/5" />
          <p className="eyebrow text-orange">{t(`loyalty.tiers.${info.tier.id}`)}</p>
          <p className="mt-3 font-display text-[64px] font-semibold leading-none">{num(user.loyaltyPoints)}</p>
          <p className="mt-2 text-[14px] text-cream/70">{t('loyalty.worth', { amount: money(user.loyaltyPoints * pointValue) })}</p>
          {info.next ? (
            <div className="mt-8">
              <div className="flex justify-between text-[12.5px] text-cream/70"><span>{t(`loyalty.tiers.${info.tier.id}`)}</span><span>{t(`loyalty.tiers.${info.next.id}`)}</span></div>
              <div className="mt-2 h-2 overflow-hidden rounded-full bg-forest-800"><div className="h-full rounded-full bg-orange" style={{ width: `${info.progress}%` }} /></div>
              <p className="mt-2 text-[13px] text-cream/80">{t('loyalty.toNext', { points: num(info.toNext), tier: t(`loyalty.tiers.${info.next.id}`) })}</p>
            </div>
          ) : <p className="mt-8 text-[14px] text-cream/80">{t('loyalty.topTier')}</p>}
        </section>
        <section className="rounded-[28px] bg-white p-7">
          <h2 className="font-display text-[26px] font-semibold text-forest">{t('loyalty.how')}</h2>
          <ul className="mt-4 space-y-3 text-[14px]">
            <li className="flex gap-3"><Check className="size-4 shrink-0 text-success" />{t('loyalty.rule1', { points: pointsPerTmt })}</li>
            <li className="flex gap-3"><Check className="size-4 shrink-0 text-success" />{t('loyalty.rule2', { amount: money(100 * pointValue) })}</li>
            <li className="flex gap-3"><Check className="size-4 shrink-0 text-success" />{t('loyalty.rule3', { percent: db.settings.loyalty.maxRedeemPercent })}</li>
          </ul>
          <div className="mt-6 grid grid-cols-3 gap-2 text-center">
            {TIERS.map((tier) => (
              <div key={tier.id} className={cn('rounded-2xl p-3', tier.id === info.tier.id ? 'bg-forest text-cream' : 'bg-sand')}>
                <p className="text-[13px] font-bold">{t(`loyalty.tiers.${tier.id}`)}</p>
                <p className="text-[11.5px] opacity-75">{num(tier.min)}+</p>
                <p className="mt-1 text-[11.5px] font-semibold">{tier.bonus ? `+${tier.bonus}%` : '—'}</p>
              </div>
            ))}
          </div>
        </section>
      </div>
      <section className="mt-6 rounded-[28px] bg-white p-6">
        <h2 className="font-display text-[26px] font-semibold text-forest">{t('loyalty.history')}</h2>
        <ul className="mt-4 divide-y divide-line">
          {entries.map((e) => (
            <li key={e.id} className="flex items-center justify-between gap-3 py-3 text-[14px]">
              <span><span className="block font-semibold">{t(`loyalty.reason.${e.reason}`)}{e.orderNumber && ` · ${e.orderNumber}`}</span><span className="text-[12.5px] text-muted">{date(e.at)}</span></span>
              <span className={cn('font-bold tabular-nums', e.delta > 0 ? 'text-success' : 'text-danger')}>{e.delta > 0 ? '+' : ''}{num(e.delta)}</span>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}

/* ───────────────────────── Notifications ───────────────────────── */
export function NotificationsPage() {
  const { t, date } = useI18n();
  const user = useMe();
  const db = useData();
  const text = useNotificationText();
  useTitle(t('account.notifications'));
  const items = db.notifications.filter((n) => n.audience === user.id);
  return (
    <>
      <AccountHeading title={t('account.notifications')} text={t('notifications.text')} action={items.some((n) => !n.read) && <Button variant="outline" onClick={() => accountService.markAllRead(user.id)}>{t('notifications.markAll')}</Button>} />
      {items.length === 0 ? (
        <EmptyState icon={<Bell className="size-7" />} title={t('notifications.empty')} />
      ) : (
        <ul className="space-y-3">
          {items.map((n) => (
            <li key={n.id} className={cn('flex items-start gap-4 rounded-[22px] p-5', n.read ? 'bg-white/60' : 'bg-white shadow-soft')}>
              <span className={cn('mt-1.5 size-2.5 shrink-0 rounded-full', n.read ? 'bg-line' : 'bg-orange')} />
              <div className="min-w-0 flex-1">
                <p className={cn('text-[14.5px]', !n.read && 'font-semibold')}>{text(n)}</p>
                <p className="mt-1 text-[12.5px] text-muted">{date(n.createdAt, 'dateTime')}</p>
                <div className="mt-2 flex flex-wrap gap-4 text-[12.5px] font-semibold">
                  {n.link && <Link to={n.link} onClick={() => accountService.markNotificationRead(n.id)} className="text-forest hover:underline">{t('notifications.open')}</Link>}
                  {!n.read && <button type="button" onClick={() => accountService.markNotificationRead(n.id)} className="text-muted hover:text-forest">{t('notifications.markRead')}</button>}
                  <button type="button" onClick={() => accountService.deleteNotification(n.id)} className="text-muted hover:text-danger">{t('common.delete')}</button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
