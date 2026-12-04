import { useMemo, useState, type FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Download, Pencil, Phone, Plus, Trash2 } from 'lucide-react';
import type { Coupon, CouponType, Order, OrderStatus, PaymentStatus } from '@/types';
import { useI18n } from '@/i18n';
import { useData } from '@/context/DataContext';
import { useToast } from '@/context/ToastContext';
import { useCatalog } from '@/hooks/useCatalog';
import { useTitle } from '@/hooks';
import { nextStatuses, orderService } from '@/services/order.service';
import { adminService } from '@/services/admin.service';
import { ApiError } from '@/services/http';
import { revenueByMonth, salesByCategory, topProducts } from '@/features/analytics';
import { slotLabel } from '@/features/delivery';
import { normalize } from '@/features/catalog';
import { addDays, monthShort, round2, toISODate } from '@/utils/format';
import { downloadFile, toCsv } from '@/utils/misc';
import { AdminPageHeader, Card, DataTable, FilterSelect, Pager, SearchInput, Toggle, usePaged } from '@/components/admin/AdminUI';
import { BarChart, RankBars } from '@/components/admin/Charts';
import { Badge, Segmented } from '@/components/ui/Display';
import { Button } from '@/components/ui/Button';
import { Input, Select } from '@/components/ui/Form';
import { ConfirmDialog, Drawer, Modal } from '@/components/ui/Overlay';
import { OrderTimeline, PaymentBadge, StatusBadge } from '@/components/order/OrderParts';
import { LocalizedInput } from './AdminProducts';

const STATUSES: OrderStatus[] = ['pending', 'confirmed', 'packed', 'shipped', 'delivered', 'cancelled'];

/* ───────────────────────── Order drawer ───────────────────────── */
export function OrderDrawer({ order, onClose }: { order: Order | undefined; onClose: () => void }) {
  const { t, tx, l, money, date, unit } = useI18n();
  const db = useData();
  const toast = useToast();
  const [confirm, setConfirm] = useState<OrderStatus | null>(null);
  if (!order) return null;
  const couriers = db.users.filter((u) => u.staffRoleId === 'role-courier' && u.status === 'active');
  const slot = db.settings.slots.find((s) => s.id === order.delivery.slotId);
  const zone = db.settings.zones.find((z) => z.id === order.address.zoneId);

  const setStatus = async (s: OrderStatus) => {
    try {
      await orderService.updateStatus(order.id, s);
      toast.success(t('admin.orders.statusChanged', { number: order.number, status: t(`status.${s}`) }));
    } catch (e) {
      toast.error(tx(e instanceof ApiError ? e.key : 'errors.generic'));
    }
    setConfirm(null);
  };
  return (
    <Drawer open onClose={onClose} widthClass="max-w-xl" title={<span className="flex items-center gap-3">{order.number} <StatusBadge status={order.status} /></span>}>
      <div className="space-y-6 p-5 sm:p-6">
        <div className="flex flex-wrap gap-2">
          {nextStatuses(order.status).map((s) => (
            <Button key={s} size="sm" variant={s === 'cancelled' ? 'outline' : 'primary'} className={s === 'cancelled' ? 'text-danger' : ''} onClick={() => (s === 'cancelled' ? setConfirm(s) : setStatus(s))}>
              {s === 'cancelled' ? t('admin.orders.cancel') : t('admin.orders.markAs', { status: t(`status.${s}`) })}
            </Button>
          ))}
          {nextStatuses(order.status).length === 0 && <p className="text-[13px] text-muted">{t('admin.orders.final')}</p>}
        </div>
        <div className="rounded-2xl bg-white p-5"><OrderTimeline order={order} /></div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="rounded-2xl bg-white p-4 text-[13.5px]">
            <p className="eyebrow mb-2 text-muted">{t('admin.col.customer')}</p>
            <p className="font-semibold">{order.customer.name}</p>
            <a href={`tel:${order.customer.phone.replace(/[^\d+]/g, '')}`} className="mt-1 flex items-center gap-1.5 text-forest hover:underline"><Phone className="size-3.5" />{order.customer.phone}</a>
            {order.customer.email && <p className="text-muted">{order.customer.email}</p>}
            {!order.userId && <Badge tone="muted" className="mt-2">{t('admin.orders.guest')}</Badge>}
          </div>
          <div className="rounded-2xl bg-white p-4 text-[13.5px]">
            <p className="eyebrow mb-2 text-muted">{t('admin.nav.delivery')}</p>
            <p className="font-semibold">{date(order.delivery.date)}{slot && `, ${slotLabel(slot)}`}</p>
            <p className="text-muted">{l(zone?.name)}, {order.address.district}, {order.address.street} {order.address.house}{order.address.apartment ? `, ${order.address.apartment}` : ''}</p>
            {order.address.note && <p className="text-[12.5px] text-muted">“{order.address.note}”</p>}
          </div>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Select label={t('admin.orders.courier')} value={order.delivery.courierId ?? ''} onChange={async (e) => { await orderService.assignCourier(order.id, e.target.value || undefined); toast.success(t('admin.orders.courierAssigned')); }} options={[{ value: '', label: t('admin.orders.unassigned') }, ...couriers.map((c) => ({ value: c.id, label: c.name }))]} />
          <Select label={`${t('checkout.payment')} · ${t(`payment.${order.payment.method}`)}`} value={order.payment.status} onChange={async (e) => { await orderService.updatePaymentStatus(order.id, e.target.value as PaymentStatus); toast.success(t('admin.saved')); }} options={(['unpaid', 'awaiting', 'paid', 'refunded'] as PaymentStatus[]).map((s) => ({ value: s, label: t(`paymentStatus.${s}`) }))} />
        </div>
        <div className="rounded-2xl bg-white p-4">
          <ul className="divide-y divide-line">
            {order.items.map((i) => (
              <li key={i.productId} className="flex items-center gap-3 py-2.5 text-[13.5px]">
                <img src={i.image} alt="" className="size-10 rounded-lg object-cover" />
                <span className="min-w-0 flex-1"><span className="block truncate font-semibold">{l(i.name)}</span><span className="text-[12px] text-muted">{unit(i.unit, i.unitSize)} · {i.quantity} × {money(i.unitPrice)}</span></span>
                <span className="font-semibold">{money(i.unitPrice * i.quantity)}</span>
              </li>
            ))}
          </ul>
          <dl className="mt-3 space-y-1.5 border-t border-line pt-3 text-[13.5px]">
            <div className="flex justify-between"><dt className="text-muted">{t('cart.subtotal')}</dt><dd>{money(order.subtotal)}</dd></div>
            {order.couponDiscount > 0 && <div className="flex justify-between"><dt className="text-muted">{t('cart.couponDiscount')} ({order.couponCode})</dt><dd>−{money(order.couponDiscount)}</dd></div>}
            {order.pointsDiscount > 0 && <div className="flex justify-between"><dt className="text-muted">{t('checkout.pointsDiscount', { points: order.pointsRedeemed })}</dt><dd>−{money(order.pointsDiscount)}</dd></div>}
            <div className="flex justify-between"><dt className="text-muted">{t('cart.delivery')}</dt><dd>{money(order.deliveryFee)}</dd></div>
            <div className="flex justify-between text-[15px] font-bold text-forest"><dt>{t('cart.total')}</dt><dd>{money(order.total)}</dd></div>
          </dl>
        </div>
        <div className="rounded-2xl bg-white p-4 text-[13.5px]">
          <p><span className="text-muted">{t('checkout.substitutionTitle')}:</span> {t(`substitution.${order.substitution}`)}</p>
          {order.notes && <p className="mt-1"><span className="text-muted">{t('checkout.notes')}:</span> {order.notes}</p>}
        </div>
      </div>
      <ConfirmDialog open={!!confirm} onClose={() => setConfirm(null)} title={t('admin.orders.cancelTitle')} message={t('admin.orders.cancelText')} confirmLabel={t('admin.orders.cancel')} onConfirm={() => setStatus('cancelled')} />
    </Drawer>
  );
}

/* ───────────────────────── Orders ───────────────────────── */
export function AdminOrders() {
  const { t, money, date } = useI18n();
  const db = useData();
  const [params, setParams] = useSearchParams();
  useTitle(t('admin.nav.orders'));
  const [q, setQ] = useState('');
  const [status, setStatus] = useState<'all' | OrderStatus>('all');
  const [page, setPage] = useState(1);
  const openId = params.get('open');
  const open = db.orders.find((o) => o.id === openId);
  const rows = useMemo(() => [...db.orders].reverse().filter((o) => (status === 'all' || o.status === status) && (!q || normalize(`${o.number} ${o.customer.name} ${o.customer.phone}`).includes(normalize(q)))), [db.orders, q, status]);
  const paged = usePaged(rows, page, 15);
  const counts = (s: OrderStatus) => db.orders.filter((o) => o.status === s).length;

  return (
    <>
      <AdminPageHeader title={t('admin.nav.orders')} text={t('admin.orders.text')} />
      <Segmented className="mb-4" size="sm" value={status} onChange={(v) => { setStatus(v); setPage(1); }} options={[{ value: 'all', label: `${t('common.all')} (${db.orders.length})` }, ...STATUSES.map((s) => ({ value: s, label: `${t(`status.${s}`)} (${counts(s)})` }))]} />
      <Card padded={false}>
        <div className="p-4"><SearchInput value={q} onChange={(v) => { setQ(v); setPage(1); }} placeholder={t('admin.orders.search')} /></div>
        <DataTable rows={paged.slice} rowKey={(o) => o.id} onRowClick={(o) => setParams({ open: o.id })} columns={[
          { key: 'n', header: t('admin.col.order'), cell: (o) => <span className="font-bold text-forest">{o.number}</span> },
          { key: 'd', header: t('admin.col.date'), cell: (o) => <span className="text-muted">{date(o.createdAt, 'dateTime')}</span> },
          { key: 'c', header: t('admin.col.customer'), cell: (o) => <div><p className="font-semibold">{o.customer.name}</p><p className="text-[12px] text-muted">{o.customer.phone}</p></div> },
          { key: 'del', header: t('admin.nav.delivery'), cell: (o) => <span className="text-[13px]">{date(o.delivery.date, 'dayMonth')} · {slotLabel(db.settings.slots.find((s) => s.id === o.delivery.slotId) ?? db.settings.slots[0])}</span> },
          { key: 'p', header: t('checkout.payment'), cell: (o) => <PaymentBadge status={o.payment.status} /> },
          { key: 's', header: t('admin.col.status'), cell: (o) => <StatusBadge status={o.status} /> },
          { key: 't', header: t('admin.col.total'), align: 'right', cell: (o) => <span className="font-semibold">{money(o.total)}</span> },
        ]} />
        <Pager page={paged.page} pages={paged.pages} onChange={setPage} />
      </Card>
      <OrderDrawer order={open} onClose={() => setParams({})} />
    </>
  );
}

/* ───────────────────────── Payments ───────────────────────── */
export function AdminPayments() {
  const { t, money, date } = useI18n();
  const db = useData();
  const toast = useToast();
  useTitle(t('admin.nav.payments'));
  const [method, setMethod] = useState('all');
  const [status, setStatus] = useState('all');
  const [page, setPage] = useState(1);
  const rows = [...db.orders].reverse().filter((o) => (method === 'all' || o.payment.method === method) && (status === 'all' || o.payment.status === status));
  const paged = usePaged(rows, page, 15);
  const sum = (s: PaymentStatus) => round2(db.orders.filter((o) => o.payment.status === s).reduce((x, o) => x + o.total, 0));
  return (
    <>
      <AdminPageHeader title={t('admin.nav.payments')} text={t('admin.payments.text')} />
      <div className="mb-5 grid gap-4 sm:grid-cols-4">
        {(['paid', 'unpaid', 'awaiting', 'refunded'] as PaymentStatus[]).map((s) => (
          <div key={s} className="rounded-[22px] border border-line bg-white p-5"><PaymentBadge status={s} /><p className="mt-3 text-2xl font-bold text-forest">{money(sum(s))}</p></div>
        ))}
      </div>
      <p className="mb-5 rounded-2xl bg-orange-50 px-5 py-4 text-[13.5px] text-orange-700">{t('admin.payments.gatewayNote')}</p>
      <Card padded={false}>
        <div className="flex flex-wrap gap-2 p-4">
          <FilterSelect label={t('checkout.payment')} value={method} onChange={(v) => { setMethod(v); setPage(1); }} options={[{ value: 'all', label: t('admin.payments.allMethods') }, ...(['cash', 'card_on_delivery', 'online_card'] as const).map((m) => ({ value: m, label: t(`payment.${m}`) }))]} />
          <FilterSelect label={t('admin.col.status')} value={status} onChange={(v) => { setStatus(v); setPage(1); }} options={[{ value: 'all', label: t('admin.allStatuses') }, ...(['unpaid', 'awaiting', 'paid', 'refunded'] as const).map((s) => ({ value: s, label: t(`paymentStatus.${s}`) }))]} />
        </div>
        <DataTable rows={paged.slice} rowKey={(o) => o.id} columns={[
          { key: 'n', header: t('admin.col.order'), cell: (o) => <span className="font-bold text-forest">{o.number}</span> },
          { key: 'd', header: t('admin.col.date'), cell: (o) => <span className="text-muted">{date(o.createdAt, 'dateTime')}</span> },
          { key: 'm', header: t('admin.payments.method'), cell: (o) => <span>{t(`payment.${o.payment.method}`)}{o.payment.cardLast4 && <span className="text-muted"> · {o.payment.cardBrand} •••• {o.payment.cardLast4}</span>}</span> },
          { key: 'r', header: t('admin.payments.reference'), cell: (o) => <span className="font-mono text-[12px] text-muted">{o.payment.reference ?? '—'}</span> },
          { key: 'a', header: t('admin.col.total'), align: 'right', cell: (o) => <span className="font-semibold">{money(o.total)}</span> },
          { key: 's', header: t('admin.col.status'), cell: (o) => (
            <select value={o.payment.status} aria-label={t('admin.col.status')} onChange={async (e) => { await orderService.updatePaymentStatus(o.id, e.target.value as PaymentStatus); toast.success(t('admin.saved')); }} className="h-8 rounded-full border border-line bg-white px-3 text-[12.5px] font-semibold">
              {(['unpaid', 'awaiting', 'paid', 'refunded'] as const).map((s) => <option key={s} value={s}>{t(`paymentStatus.${s}`)}</option>)}
            </select>) },
        ]} />
        <Pager page={paged.page} pages={paged.pages} onChange={setPage} />
      </Card>
    </>
  );
}

/* ───────────────────────── Coupons ───────────────────────── */
type CouponForm = { id?: string; code: string; type: CouponType; value: string; minOrder: string; expiresAt: string; usageLimit: string; active: boolean; description: Coupon['description'] };

export function AdminCoupons() {
  const { t, tx, l, money, date } = useI18n();
  const db = useData();
  const toast = useToast();
  useTitle(t('admin.nav.coupons'));
  const [edit, setEdit] = useState<CouponForm | null>(null);
  const [error, setError] = useState('');
  const [del, setDel] = useState<Coupon | null>(null);
  const today = toISODate(new Date());

  const save = async (e: FormEvent) => {
    e.preventDefault();
    if (!edit) return;
    if (!/^[A-Z0-9_-]{3,20}$/i.test(edit.code.trim())) return setError(t('admin.coupons.codeError'));
    if (edit.type !== 'free_delivery' && !(Number(edit.value) > 0)) return setError(t('admin.coupons.valueError'));
    if (edit.type === 'percent' && Number(edit.value) > 90) return setError(t('admin.products.maxDiscount'));
    if (!edit.description.tk || !edit.description.ru || !edit.description.en) return setError(t('admin.products.allLanguages'));
    try {
      await adminService.saveCoupon({ id: edit.id, code: edit.code, type: edit.type, value: Number(edit.value) || 0, minOrder: Number(edit.minOrder) || 0, expiresAt: edit.expiresAt || undefined, usageLimit: edit.usageLimit ? Number(edit.usageLimit) : undefined, active: edit.active, description: edit.description });
      setEdit(null);
      toast.success(t('admin.saved'));
    } catch (err) {
      setError(tx(err instanceof ApiError ? err.key : 'errors.generic'));
    }
  };
  const statusOf = (c: Coupon) => (!c.active ? 'inactive' : c.expiresAt && c.expiresAt < today ? 'expired' : c.usageLimit !== undefined && c.usedCount >= c.usageLimit ? 'exhausted' : 'active');

  return (
    <>
      <AdminPageHeader title={t('admin.nav.coupons')} text={t('admin.coupons.text')} actions={<Button icon={<Plus className="size-4" />} onClick={() => { setError(''); setEdit({ code: '', type: 'percent', value: '10', minOrder: '0', expiresAt: toISODate(addDays(new Date(), 30)), usageLimit: '', active: true, description: { tk: '', ru: '', en: '' } }); }}>{t('admin.coupons.new')}</Button>} />
      <Card padded={false}>
        <DataTable rows={db.coupons} rowKey={(c) => c.id} columns={[
          { key: 'c', header: t('admin.coupons.code'), cell: (c) => <div><p className="font-mono font-bold text-forest">{c.code}</p><p className="max-w-64 truncate text-[12px] text-muted">{l(c.description)}</p></div> },
          { key: 'v', header: t('admin.coupons.discount'), cell: (c) => (c.type === 'percent' ? `${c.value}%` : c.type === 'fixed' ? money(c.value) : t('offers.freeDelivery')) },
          { key: 'm', header: t('admin.coupons.minOrder'), align: 'right', cell: (c) => money(c.minOrder) },
          { key: 'u', header: t('admin.coupons.used'), align: 'right', cell: (c) => `${c.usedCount}${c.usageLimit !== undefined ? ` / ${c.usageLimit}` : ''}` },
          { key: 'e', header: t('admin.coupons.expires'), cell: (c) => (c.expiresAt ? date(c.expiresAt) : '—') },
          { key: 's', header: t('admin.col.status'), cell: (c) => { const s = statusOf(c); return <Badge tone={s === 'active' ? 'success' : s === 'inactive' ? 'muted' : 'danger'}>{t(`admin.coupons.status.${s}`)}</Badge>; } },
          { key: 'on', header: t('admin.coupons.enabled'), align: 'center', cell: (c) => <Toggle checked={c.active} label={t('admin.coupons.enabled')} onChange={async (v) => { await adminService.saveCoupon({ ...c, active: v }); toast.success(t('admin.saved')); }} /> },
          { key: 'a', header: '', align: 'right', cell: (c) => (
            <div className="flex justify-end gap-1">
              <button type="button" onClick={() => { setError(''); setEdit({ ...c, value: String(c.value), minOrder: String(c.minOrder), expiresAt: c.expiresAt ?? '', usageLimit: c.usageLimit !== undefined ? String(c.usageLimit) : '' }); }} className="rounded-full p-2 hover:bg-sand" aria-label={t('common.edit')}><Pencil className="size-4" /></button>
              <button type="button" onClick={() => setDel(c)} className="rounded-full p-2 text-danger hover:bg-sand" aria-label={t('common.delete')}><Trash2 className="size-4" /></button>
            </div>) },
        ]} />
      </Card>
      <Modal open={!!edit} onClose={() => setEdit(null)} title={edit?.id ? t('admin.coupons.edit') : t('admin.coupons.new')} footer={<><Button variant="ghost" onClick={() => setEdit(null)}>{t('common.cancel')}</Button><Button type="submit" form="coupon-form">{t('common.save')}</Button></>}>
        {edit && (
          <form id="coupon-form" onSubmit={save} noValidate className="grid gap-4 sm:grid-cols-2">
            {error && <p className="rounded-xl bg-danger/10 px-4 py-2 text-[13px] text-danger sm:col-span-2">{error}</p>}
            <Input label={t('admin.coupons.code')} value={edit.code} onChange={(e) => setEdit({ ...edit, code: e.target.value.toUpperCase() })} className="font-mono uppercase" required />
            <Select label={t('admin.coupons.type')} value={edit.type} onChange={(e) => setEdit({ ...edit, type: e.target.value as CouponType })} options={(['percent', 'fixed', 'free_delivery'] as const).map((x) => ({ value: x, label: t(`admin.coupons.types.${x}`) }))} />
            {edit.type !== 'free_delivery' && <Input label={edit.type === 'percent' ? '%' : 'TMT'} type="number" value={edit.value} onChange={(e) => setEdit({ ...edit, value: e.target.value })} />}
            <Input label={`${t('admin.coupons.minOrder')}, TMT`} type="number" value={edit.minOrder} onChange={(e) => setEdit({ ...edit, minOrder: e.target.value })} />
            <Input label={t('admin.coupons.expires')} type="date" value={edit.expiresAt} onChange={(e) => setEdit({ ...edit, expiresAt: e.target.value })} />
            <Input label={t('admin.coupons.limit')} type="number" value={edit.usageLimit} onChange={(e) => setEdit({ ...edit, usageLimit: e.target.value })} hint={t('admin.coupons.limitHint')} />
            <div className="sm:col-span-2"><LocalizedInput label={t('admin.products.description')} value={edit.description} onChange={(v) => setEdit({ ...edit, description: v })} /></div>
          </form>
        )}
      </Modal>
      <ConfirmDialog open={!!del} onClose={() => setDel(null)} title={t('admin.confirmDelete')} message={t('admin.confirmDeleteText', { name: del?.code ?? '' })} confirmLabel={t('common.delete')} onConfirm={async () => { await adminService.deleteCoupon(del!.id); setDel(null); toast.info(t('admin.deleted')); }} />
    </>
  );
}

/* ───────────────────────── Reports ───────────────────────── */
export function AdminReports() {
  const { t, l, lang, money, num } = useI18n();
  const db = useData();
  const { categories, productById, brandById } = useCatalog();
  useTitle(t('admin.nav.reports'));
  const [months, setMonths] = useState<'3' | '6' | '12'>('6');
  const m = Number(months);
  const now = new Date();
  const from = new Date(now.getFullYear(), now.getMonth() - (m - 1), 1);
  const monthly = useMemo(() => revenueByMonth(db.orders, m), [db.orders, m]);
  const byCat = useMemo(() => salesByCategory(db.orders, db.products, categories, from), [db.orders, db.products, categories, m]); // eslint-disable-line react-hooks/exhaustive-deps
  const top = useMemo(() => topProducts(db.orders, from, 10), [db.orders, m]); // eslint-disable-line react-hooks/exhaustive-deps
  const byBrand = useMemo(() => {
    const map = new Map<string, number>();
    top.forEach((x) => { const b = productById.get(x.productId)?.brandId; if (b) map.set(b, (map.get(b) ?? 0) + x.revenue); });
    return [...map.entries()].sort((a, b) => b[1] - a[1]);
  }, [top, productById]);
  const total = monthly.reduce((s, x) => s + x.revenue, 0);
  const orders = monthly.reduce((s, x) => s + x.orders, 0);

  const exportCsv = () => {
    const rows: (string | number)[][] = [[t('admin.reports.month'), t('admin.kpi.orders'), `${t('admin.kpi.revenue')} (TMT)`], ...monthly.map((x) => [`${x.year}-${String(x.month + 1).padStart(2, '0')}`, x.orders, x.revenue.toFixed(2)]), [], [t('admin.col.category'), `${t('admin.kpi.revenue')} (TMT)`], ...byCat.map((c) => [l(c.category.name), c.revenue.toFixed(2)]), [], [t('admin.col.product'), t('admin.reports.units'), `${t('admin.kpi.revenue')} (TMT)`], ...top.map((x) => [l(productById.get(x.productId)?.name), x.qty, x.revenue.toFixed(2)])];
    downloadFile(`fresora-sales-${toISODate(now)}.csv`, toCsv(rows));
  };
  const exportOrders = () => {
    const rows: (string | number)[][] = [['number', 'date', 'customer', 'phone', 'status', 'payment', 'payment_status', 'items', 'subtotal', 'discount', 'delivery', 'total'], ...db.orders.filter((o) => new Date(o.createdAt) >= from).map((o) => [o.number, o.createdAt, o.customer.name, o.customer.phone, o.status, o.payment.method, o.payment.status, o.items.length, o.subtotal, o.couponDiscount + o.pointsDiscount, o.deliveryFee, o.total])];
    downloadFile(`fresora-orders-${toISODate(now)}.csv`, toCsv(rows));
  };

  return (
    <>
      <AdminPageHeader title={t('admin.nav.reports')} text={t('admin.reports.text')} actions={<>
        <Segmented size="sm" value={months} onChange={setMonths} options={[{ value: '3', label: t('admin.reports.months', { count: 3 }) }, { value: '6', label: t('admin.reports.months', { count: 6 }) }, { value: '12', label: t('admin.reports.months', { count: 12 }) }]} />
        <Button size="sm" variant="outline" icon={<Download className="size-4" />} onClick={exportCsv}>{t('admin.reports.exportSummary')}</Button>
        <Button size="sm" variant="outline" icon={<Download className="size-4" />} onClick={exportOrders}>{t('admin.reports.exportOrders')}</Button>
      </>} />
      <div className="mb-5 grid gap-4 sm:grid-cols-3">
        <div className="rounded-[22px] border border-line bg-white p-5"><p className="text-[13px] text-muted">{t('admin.kpi.revenue')}</p><p className="mt-2 text-2xl font-bold text-forest">{money(total)}</p></div>
        <div className="rounded-[22px] border border-line bg-white p-5"><p className="text-[13px] text-muted">{t('admin.kpi.orders')}</p><p className="mt-2 text-2xl font-bold text-forest">{num(orders)}</p></div>
        <div className="rounded-[22px] border border-line bg-white p-5"><p className="text-[13px] text-muted">{t('admin.kpi.avgOrder')}</p><p className="mt-2 text-2xl font-bold text-forest">{money(orders ? total / orders : 0)}</p></div>
      </div>
      <Card title={t('admin.reports.monthly')}>
        <BarChart ariaLabel={t('admin.reports.monthly')} format={money} data={monthly.map((x) => ({ label: monthShort(x.month, lang), tooltipLabel: `${monthShort(x.month, lang)} ${x.year} · ${t('admin.ordersCount', { count: x.orders })}`, value: x.revenue }))} />
      </Card>
      <div className="mt-5 grid gap-5 xl:grid-cols-2">
        <Card title={t('admin.dashboard.byCategory')}><RankBars format={money} rows={byCat.map((c) => ({ label: l(c.category.name), value: c.revenue }))} /></Card>
        <Card title={t('admin.reports.byBrand')}><RankBars format={money} rows={byBrand.map(([id, v]) => ({ label: brandById.get(id)?.name ?? id, value: round2(v) }))} /></Card>
      </div>
      <Card className="mt-5" title={t('admin.reports.topProducts')} padded={false}>
        <DataTable rows={top} rowKey={(x) => x.productId} columns={[
          { key: 'r', header: '#', cell: (x) => <span className="text-muted">{top.indexOf(x) + 1}</span> },
          { key: 'p', header: t('admin.col.product'), cell: (x) => <span className="font-semibold">{l(productById.get(x.productId)?.name)}</span> },
          { key: 'q', header: t('admin.reports.units'), align: 'right', cell: (x) => num(x.qty) },
          { key: 'v', header: t('admin.kpi.revenue'), align: 'right', cell: (x) => <span className="font-semibold">{money(x.revenue)}</span> },
          { key: 's', header: t('admin.reports.share'), align: 'right', cell: (x) => `${total ? Math.round((x.revenue / total) * 100) : 0}%` },
        ]} />
      </Card>
    </>
  );
}
