import { useMemo, useState, type FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Check, EyeOff, Mail, Pencil, Plus, RotateCcw, Trash2, Truck } from 'lucide-react';
import type { Permission, PublicUser, StaffRole, StoreSettings, User } from '@/types';
import { LANGS, useI18n } from '@/i18n';
import { useData } from '@/context/DataContext';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { useCatalog } from '@/hooks/useCatalog';
import { useTitle } from '@/hooks';
import { adminService } from '@/services/admin.service';
import { catalogService } from '@/services/catalog.service';
import { orderService } from '@/services/order.service';
import { ApiError } from '@/services/http';
import { ALL_PERMISSIONS } from '@/data/seed';
import { deliveryDays, slotLabel } from '@/features/delivery';
import { normalize } from '@/features/catalog';
import { cn } from '@/utils/misc';
import { hasErrors, rules, validate, type Errors } from '@/utils/validation';
import { AdminPageHeader, Card, DataTable, Pager, SearchInput, Toggle, usePaged } from '@/components/admin/AdminUI';
import { Badge, Segmented, Stars } from '@/components/ui/Display';
import { Button } from '@/components/ui/Button';
import { Input, Select } from '@/components/ui/Form';
import { ConfirmDialog, Modal } from '@/components/ui/Overlay';
import { StatusBadge } from '@/components/order/OrderParts';
import { initials } from '@/components/layout/HeaderParts';
import { LocalizedInput } from './AdminProducts';
import { OrderDrawer } from './AdminSalesPages';

/* ───────────────────────── Customers ───────────────────────── */
export function AdminCustomers() {
  const { t, money, date, num } = useI18n();
  const db = useData();
  const toast = useToast();
  const [params, setParams] = useSearchParams();
  useTitle(t('admin.nav.customers'));
  const tab = (params.get('tab') as 'customers' | 'messages' | 'subscribers') || 'customers';
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const [view, setView] = useState<User | null>(null);
  const [orderId, setOrderId] = useState<string | null>(null);

  const stats = useMemo(() => {
    const m = new Map<string, { orders: number; spent: number; last?: string }>();
    db.orders.forEach((o) => {
      if (!o.userId || o.status === 'cancelled') return;
      const s = m.get(o.userId) ?? { orders: 0, spent: 0 };
      s.orders += 1;
      s.spent += o.total;
      if (!s.last || o.createdAt > s.last) s.last = o.createdAt;
      m.set(o.userId, s);
    });
    return m;
  }, [db.orders]);
  const customers = db.users.filter((u) => u.role === 'customer' && (!q || normalize(`${u.name} ${u.email} ${u.phone}`).includes(normalize(q))));
  const paged = usePaged(customers, page, 15);
  const newMessages = db.messages.filter((m) => m.status === 'new').length;

  return (
    <>
      <AdminPageHeader title={t('admin.nav.customers')} text={t('admin.customers.text')} />
      <Segmented className="mb-4" size="sm" value={tab} onChange={(v) => setParams({ tab: v })} options={[
        { value: 'customers', label: `${t('admin.nav.customers')} (${db.users.filter((u) => u.role === 'customer').length})` },
        { value: 'messages', label: `${t('admin.customers.messages')}${newMessages ? ` (${newMessages})` : ''}` },
        { value: 'subscribers', label: `${t('admin.customers.subscribers')} (${db.subscribers.length})` },
      ]} />
      {tab === 'customers' && (
        <Card padded={false}>
          <div className="p-4"><SearchInput value={q} onChange={(v) => { setQ(v); setPage(1); }} placeholder={t('admin.customers.search')} /></div>
          <DataTable rows={paged.slice} rowKey={(u) => u.id} onRowClick={setView} columns={[
            { key: 'n', header: t('admin.col.customer'), cell: (u) => <div className="flex items-center gap-3"><span className="flex size-9 items-center justify-center rounded-full bg-sage-100 text-[12px] font-bold text-sage-700">{initials(u.name)}</span><div><p className="font-semibold">{u.name}</p><p className="text-[12px] text-muted">{u.email}</p></div></div> },
            { key: 'p', header: t('common.phone'), cell: (u) => <span className="text-muted">{u.phone}</span> },
            { key: 'o', header: t('admin.kpi.orders'), align: 'right', cell: (u) => num(stats.get(u.id)?.orders ?? 0) },
            { key: 's', header: t('admin.customers.spent'), align: 'right', cell: (u) => <span className="font-semibold">{money(stats.get(u.id)?.spent ?? 0)}</span> },
            { key: 'pts', header: t('loyalty.balance'), align: 'right', cell: (u) => num(u.loyaltyPoints) },
            { key: 'j', header: t('admin.customers.joined'), cell: (u) => <span className="text-muted">{date(u.createdAt)}</span> },
            { key: 'st', header: t('admin.col.status'), cell: (u) => <Badge tone={u.status === 'active' ? 'success' : 'danger'}>{t(`admin.customers.${u.status}`)}</Badge> },
          ]} />
          <Pager page={paged.page} pages={paged.pages} onChange={setPage} />
        </Card>
      )}
      {tab === 'messages' && (
        <div className="space-y-3">
          {db.messages.length === 0 && <p className="text-muted">{t('admin.noResults')}</p>}
          {db.messages.map((m) => (
            <div key={m.id} className={cn('rounded-[22px] border bg-white p-5', m.status === 'new' ? 'border-orange/50' : 'border-line')}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div><p className="font-semibold">{m.subject}</p><p className="text-[12.5px] text-muted">{m.name} · <a className="hover:underline" href={`mailto:${m.email}`}>{m.email}</a>{m.phone && ` · ${m.phone}`} · {date(m.createdAt, 'dateTime')}</p></div>
                <Badge tone={m.status === 'new' ? 'orange' : 'success'}>{t(`admin.customers.msg.${m.status}`)}</Badge>
              </div>
              <p className="mt-3 text-[14px] leading-relaxed">{m.message}</p>
              <div className="mt-4 flex gap-2">
                <a href={`mailto:${m.email}?subject=${encodeURIComponent(`Re: ${m.subject}`)}`} className="inline-flex h-9 items-center gap-1.5 rounded-full border border-line px-4 text-[13px] font-semibold text-forest hover:border-forest"><Mail className="size-3.5" />{t('admin.customers.reply')}</a>
                {m.status === 'new' && <Button size="sm" variant="soft" icon={<Check className="size-3.5" />} onClick={async () => { await adminService.setMessageStatus(m.id, 'answered'); toast.success(t('admin.saved')); }}>{t('admin.customers.markAnswered')}</Button>}
              </div>
            </div>
          ))}
        </div>
      )}
      {tab === 'subscribers' && (
        <Card padded={false}>
          <DataTable rows={db.subscribers} rowKey={(s) => s.email} columns={[
            { key: 'e', header: t('common.email'), cell: (s) => <span className="font-semibold">{s.email}</span> },
            { key: 'd', header: t('admin.customers.subscribedOn'), cell: (s) => <span className="text-muted">{date(s.createdAt)}</span> },
          ]} />
        </Card>
      )}
      <Modal open={!!view} onClose={() => setView(null)} size="lg" title={view?.name ?? ''} description={view ? `${view.email} · ${view.phone}` : undefined}
        footer={view && <Button variant={view.status === 'active' ? 'danger' : 'primary'} onClick={async () => { const next = view.status === 'active' ? 'blocked' : 'active'; await adminService.setCustomerStatus(view.id, next); setView({ ...view, status: next }); toast.success(t(next === 'blocked' ? 'admin.customers.blockedToast' : 'admin.customers.unblockedToast')); }}>{view.status === 'active' ? t('admin.customers.block') : t('admin.customers.unblock')}</Button>}>
        {view && (
          <div className="space-y-5">
            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="rounded-2xl bg-white p-4"><p className="text-2xl font-bold text-forest">{num(stats.get(view.id)?.orders ?? 0)}</p><p className="text-[12px] text-muted">{t('admin.kpi.orders')}</p></div>
              <div className="rounded-2xl bg-white p-4"><p className="text-2xl font-bold text-forest">{money(stats.get(view.id)?.spent ?? 0)}</p><p className="text-[12px] text-muted">{t('admin.customers.spent')}</p></div>
              <div className="rounded-2xl bg-white p-4"><p className="text-2xl font-bold text-forest">{num(view.loyaltyPoints)}</p><p className="text-[12px] text-muted">{t('loyalty.balance')}</p></div>
            </div>
            <div>
              <p className="mb-2 text-[13px] font-semibold">{t('account.addresses')}</p>
              {view.addresses.length ? view.addresses.map((a) => <p key={a.id} className="text-[13.5px] text-muted">{a.label}: {a.district}, {a.street} {a.house}</p>) : <p className="text-[13px] text-muted">—</p>}
            </div>
            <div>
              <p className="mb-2 text-[13px] font-semibold">{t('account.orders')}</p>
              <ul className="divide-y divide-line rounded-2xl bg-white">
                {db.orders.filter((o) => o.userId === view.id).reverse().slice(0, 8).map((o) => (
                  <li key={o.id}><button type="button" onClick={() => setOrderId(o.id)} className="flex w-full items-center justify-between gap-3 px-4 py-2.5 text-left text-[13.5px] hover:bg-sand/50"><span className="font-semibold">{o.number}</span><span className="text-muted">{date(o.createdAt)}</span><StatusBadge status={o.status} /><span className="font-semibold">{money(o.total)}</span></button></li>
                ))}
              </ul>
            </div>
          </div>
        )}
      </Modal>
      <OrderDrawer order={db.orders.find((o) => o.id === orderId)} onClose={() => setOrderId(null)} />
    </>
  );
}

/* ───────────────────────── Reviews ───────────────────────── */
export function AdminReviews() {
  const { t, l, date } = useI18n();
  const db = useData();
  const toast = useToast();
  const { productById } = useCatalog();
  useTitle(t('admin.nav.reviews'));
  const [status, setStatus] = useState<'pending' | 'published' | 'hidden'>('pending');
  const [del, setDel] = useState<string | null>(null);
  const rows = db.reviews.filter((r) => r.status === status).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const count = (s: string) => db.reviews.filter((r) => r.status === s).length;
  const act = async (id: string, s: 'published' | 'hidden') => { await catalogService.moderateReview(id, s); toast.success(t(s === 'published' ? 'admin.reviews.published' : 'admin.reviews.hiddenToast')); };
  return (
    <>
      <AdminPageHeader title={t('admin.nav.reviews')} text={t('admin.reviews.text')} />
      <Segmented className="mb-5" size="sm" value={status} onChange={setStatus} options={(['pending', 'published', 'hidden'] as const).map((s) => ({ value: s, label: `${t(`admin.reviews.status.${s}`)} (${count(s)})` }))} />
      <div className="space-y-3">
        {rows.length === 0 && <Card><p className="text-center text-muted">{t('admin.noResults')}</p></Card>}
        {rows.map((r) => {
          const p = productById.get(r.productId);
          return (
            <div key={r.id} className="flex flex-col gap-4 rounded-[22px] border border-line bg-white p-5 sm:flex-row">
              {p && <img src={p.images[0]} alt="" className="size-16 shrink-0 rounded-xl object-cover" />}
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-3"><p className="font-semibold">{l(p?.name)}</p><Stars value={r.rating} size={13} /></div>
                <p className="mt-1 text-[12.5px] text-muted">{r.author} · {date(r.createdAt, 'dateTime')}</p>
                <p className="mt-2 text-[14px] leading-relaxed">{r.comment}</p>
              </div>
              <div className="flex shrink-0 flex-wrap gap-2 sm:flex-col">
                {r.status !== 'published' && <Button size="sm" icon={<Check className="size-3.5" />} onClick={() => act(r.id, 'published')}>{t('admin.reviews.approve')}</Button>}
                {r.status !== 'hidden' && <Button size="sm" variant="outline" icon={<EyeOff className="size-3.5" />} onClick={() => act(r.id, 'hidden')}>{t('admin.reviews.hide')}</Button>}
                <Button size="sm" variant="ghost" className="text-danger" icon={<Trash2 className="size-3.5" />} onClick={() => setDel(r.id)}>{t('common.delete')}</Button>
              </div>
            </div>
          );
        })}
      </div>
      <ConfirmDialog open={!!del} onClose={() => setDel(null)} title={t('admin.confirmDelete')} message={t('admin.reviews.deleteText')} confirmLabel={t('common.delete')} onConfirm={async () => { await catalogService.deleteReview(del!); setDel(null); toast.info(t('admin.deleted')); }} />
    </>
  );
}

/* ───────────────────────── Delivery ───────────────────────── */
export function AdminDelivery() {
  const { t, l, money, date } = useI18n();
  const db = useData();
  const toast = useToast();
  useTitle(t('admin.nav.delivery'));
  const days = deliveryDays(db.settings, db.settings.zones[0], db.orders);
  const [day, setDay] = useState(days[0].date);
  const [settings, setSettings] = useState<StoreSettings>(db.settings);
  const [orderId, setOrderId] = useState<string | null>(null);
  const couriers = db.users.filter((u) => u.staffRoleId === 'role-courier' && u.status === 'active');
  const dayOrders = db.orders.filter((o) => o.delivery.date === day && o.status !== 'cancelled');
  const saveZones = async () => {
    if (settings.zones.some((z) => !(z.fee >= 0) || !(z.freeFrom >= 0)) || settings.slots.some((s) => !(s.capacity >= 0))) return toast.error(t('validation.number'));
    await adminService.saveSettings({ ...db.settings, zones: settings.zones, slots: settings.slots });
    toast.success(t('admin.saved'));
  };
  return (
    <>
      <AdminPageHeader title={t('admin.nav.delivery')} text={t('admin.delivery.text')} />
      <Card title={t('admin.delivery.schedule')} action={<Segmented size="sm" value={day} onChange={setDay} options={days.slice(0, 5).map((d) => ({ value: d.date, label: date(d.date, 'weekdayDay') }))} />}>
        <div className="grid gap-4 lg:grid-cols-4">
          {db.settings.slots.map((s) => {
            const list = dayOrders.filter((o) => o.delivery.slotId === s.id);
            return (
              <div key={s.id} className="rounded-2xl bg-cream p-4">
                <div className="flex items-center justify-between"><p className="font-bold text-forest">{slotLabel(s)}</p><span className="text-[12px] text-muted">{list.filter((o) => o.status !== 'delivered').length}/{s.capacity}</span></div>
                <div className="mt-2 h-1.5 rounded-full bg-sand"><div className="h-full rounded-full bg-forest" style={{ width: `${Math.min(100, (list.filter((o) => o.status !== 'delivered').length / Math.max(1, s.capacity)) * 100)}%` }} /></div>
                <ul className="mt-3 space-y-2">
                  {list.map((o) => (
                    <li key={o.id} className="rounded-xl bg-white p-3 text-[12.5px]">
                      <div className="flex items-center justify-between gap-2"><button type="button" onClick={() => setOrderId(o.id)} className="font-bold text-forest hover:underline">{o.number}</button><StatusBadge status={o.status} /></div>
                      <p className="mt-1 truncate text-muted">{o.address.district}, {o.address.street} {o.address.house}</p>
                      <select value={o.delivery.courierId ?? ''} aria-label={t('admin.orders.courier')} onChange={async (e) => { await orderService.assignCourier(o.id, e.target.value || undefined); toast.success(t('admin.orders.courierAssigned')); }} className="mt-2 h-8 w-full rounded-lg border border-line bg-white px-2 text-[12px]">
                        <option value="">{t('admin.orders.unassigned')}</option>
                        {couriers.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                      </select>
                    </li>
                  ))}
                  {list.length === 0 && <li className="py-3 text-center text-[12.5px] text-muted">{t('admin.delivery.noOrders')}</li>}
                </ul>
              </div>
            );
          })}
        </div>
      </Card>
      <div className="mt-5 grid gap-5 xl:grid-cols-[1.4fr_1fr]">
        <Card title={t('admin.delivery.zones')} action={<Button size="sm" onClick={saveZones}>{t('common.save')}</Button>} padded={false}>
          <DataTable rows={settings.zones} rowKey={(z) => z.id} columns={[
            { key: 'n', header: t('addresses.zone'), cell: (z) => <span className="font-semibold">{l(z.name)}</span> },
            { key: 'f', header: `${t('admin.delivery.fee')}, TMT`, cell: (z) => <input type="number" min="0" value={z.fee} aria-label={t('admin.delivery.fee')} onChange={(e) => setSettings({ ...settings, zones: settings.zones.map((x) => (x.id === z.id ? { ...x, fee: Number(e.target.value) } : x)) })} className="h-9 w-24 rounded-lg border border-line px-2" /> },
            { key: 'ff', header: `${t('admin.delivery.freeFrom')}, TMT`, cell: (z) => <input type="number" min="0" value={z.freeFrom} aria-label={t('admin.delivery.freeFrom')} onChange={(e) => setSettings({ ...settings, zones: settings.zones.map((x) => (x.id === z.id ? { ...x, freeFrom: Number(e.target.value) } : x)) })} className="h-9 w-24 rounded-lg border border-line px-2" /> },
            { key: 'sd', header: t('admin.delivery.sameDay'), align: 'center', cell: (z) => <Toggle checked={z.sameDay} label={t('admin.delivery.sameDay')} onChange={(v) => setSettings({ ...settings, zones: settings.zones.map((x) => (x.id === z.id ? { ...x, sameDay: v } : x)) })} /> },
            { key: 'a', header: t('admin.delivery.active'), align: 'center', cell: (z) => <Toggle checked={z.active} label={t('admin.delivery.active')} onChange={(v) => setSettings({ ...settings, zones: settings.zones.map((x) => (x.id === z.id ? { ...x, active: v } : x)) })} /> },
          ]} />
          <p className="px-5 pb-4 pt-2 text-[12.5px] text-muted">{t('admin.delivery.feeExample', { fee: money(settings.zones[0].fee) })}</p>
        </Card>
        <Card title={t('admin.delivery.slots')} action={<Button size="sm" onClick={saveZones}>{t('common.save')}</Button>}>
          <ul className="space-y-3">
            {settings.slots.map((s) => (
              <li key={s.id} className="flex items-center justify-between gap-3 rounded-xl bg-cream px-4 py-3">
                <span className="flex items-center gap-2 font-semibold"><Truck className="size-4 text-sage-700" />{slotLabel(s)}</span>
                <label className="flex items-center gap-2 text-[12.5px] text-muted">{t('admin.delivery.capacity')}
                  <input type="number" min="0" value={s.capacity} onChange={(e) => setSettings({ ...settings, slots: settings.slots.map((x) => (x.id === s.id ? { ...x, capacity: Number(e.target.value) } : x)) })} className="h-9 w-20 rounded-lg border border-line bg-white px-2 text-charcoal" />
                </label>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-[12.5px] text-muted">{t('admin.delivery.couriers', { count: couriers.length })}</p>
        </Card>
      </div>
      <OrderDrawer order={db.orders.find((o) => o.id === orderId)} onClose={() => setOrderId(null)} />
    </>
  );
}

/* ───────────────────────── Staff & roles ───────────────────────── */
type StaffForm = { id?: string; name: string; email: string; phone: string; staffRoleId: string; password: string; status: User['status'] };

export function AdminStaff() {
  const { t, tx, l, date } = useI18n();
  const db = useData();
  const { user } = useAuth();
  const toast = useToast();
  useTitle(t('admin.nav.staff'));
  const [tab, setTab] = useState<'staff' | 'roles'>('staff');
  const [edit, setEdit] = useState<StaffForm | null>(null);
  const [errors, setErrors] = useState<Errors<Record<string, string>>>({});
  const [role, setRole] = useState<(Omit<StaffRole, 'id'> & { id?: string }) | null>(null);
  const [del, setDel] = useState<{ kind: 'user' | 'role'; id: string; name: string } | null>(null);
  const staff = db.users.filter((u) => u.role !== 'customer');

  const saveStaff = async (e: FormEvent) => {
    e.preventDefault();
    if (!edit) return;
    const errs = validate(edit as unknown as Record<string, string>, { name: [rules.required], email: [rules.required, rules.email], phone: [rules.required, rules.phone], password: edit.id ? [rules.minLength(6)] : [rules.required, rules.minLength(6)] });
    setErrors(errs);
    if (hasErrors(errs)) return;
    try {
      await adminService.saveStaff({ ...edit, password: edit.password || undefined });
      setEdit(null);
      toast.success(t('admin.saved'));
    } catch (err) {
      toast.error(tx(err instanceof ApiError ? err.key : 'errors.generic'));
    }
  };
  const saveRole = async (e: FormEvent) => {
    e.preventDefault();
    if (!role) return;
    if (LANGS.some((x) => !role.name[x.code].trim())) return toast.error(t('admin.products.allLanguages'));
    try {
      await adminService.saveRole(role);
      setRole(null);
      toast.success(t('admin.saved'));
    } catch (err) {
      toast.error(tx(err instanceof ApiError ? err.key : 'errors.generic'));
    }
  };
  const remove = async () => {
    try {
      if (del!.kind === 'user') await adminService.deleteStaff(del!.id, user!.id);
      else await adminService.deleteRole(del!.id);
      toast.info(t('admin.deleted'));
    } catch (err) {
      toast.error(tx(err instanceof ApiError ? err.key : 'errors.generic'));
    }
    setDel(null);
  };

  return (
    <>
      <AdminPageHeader title={t('admin.nav.staff')} text={t('admin.staff.text')} actions={
        <Button icon={<Plus className="size-4" />} onClick={() => { setErrors({}); if (tab === 'staff') setEdit({ name: '', email: '', phone: '', staffRoleId: 'role-operator', password: '', status: 'active' }); else setRole({ name: { tk: '', ru: '', en: '' }, permissions: ['dashboard', 'orders'] }); }}>
          {tab === 'staff' ? t('admin.staff.new') : t('admin.staff.newRole')}
        </Button>} />
      <Segmented className="mb-5" size="sm" value={tab} onChange={setTab} options={[{ value: 'staff', label: `${t('admin.staff.accounts')} (${staff.length})` }, { value: 'roles', label: `${t('admin.staff.roles')} (${db.staffRoles.length})` }]} />
      {tab === 'staff' ? (
        <Card padded={false}>
          <DataTable rows={staff} rowKey={(u) => u.id} columns={[
            { key: 'n', header: t('admin.staff.member'), cell: (u: PublicUser) => <div className="flex items-center gap-3"><span className="flex size-9 items-center justify-center rounded-full bg-forest text-[12px] font-bold text-cream">{initials(u.name)}</span><div><p className="font-semibold">{u.name}{u.id === user?.id && <span className="ml-2 text-[11px] text-muted">({t('admin.staff.you')})</span>}</p><p className="text-[12px] text-muted">{u.email}</p></div></div> },
            { key: 'r', header: t('admin.staff.role'), cell: (u) => <Badge tone={u.role === 'admin' ? 'forest' : 'sage'}>{l(db.staffRoles.find((r) => r.id === u.staffRoleId)?.name)}</Badge> },
            { key: 'p', header: t('common.phone'), cell: (u) => <span className="text-muted">{u.phone}</span> },
            { key: 'j', header: t('admin.customers.joined'), cell: (u) => <span className="text-muted">{date(u.createdAt)}</span> },
            { key: 's', header: t('admin.col.status'), cell: (u) => <Badge tone={u.status === 'active' ? 'success' : 'danger'}>{t(`admin.customers.${u.status}`)}</Badge> },
            { key: 'a', header: '', align: 'right', cell: (u) => (
              <div className="flex justify-end gap-1">
                <button type="button" onClick={() => { setErrors({}); setEdit({ id: u.id, name: u.name, email: u.email, phone: u.phone, staffRoleId: u.staffRoleId ?? 'role-operator', password: '', status: u.status }); }} className="rounded-full p-2 hover:bg-sand" aria-label={t('common.edit')}><Pencil className="size-4" /></button>
                {u.id !== user?.id && <button type="button" onClick={() => setDel({ kind: 'user', id: u.id, name: u.name })} className="rounded-full p-2 text-danger hover:bg-sand" aria-label={t('common.delete')}><Trash2 className="size-4" /></button>}
              </div>) },
          ]} />
        </Card>
      ) : (
        <Card padded={false}>
          <div className="table-wrap">
            <table className="w-full min-w-[900px] text-[13px]">
              <thead>
                <tr className="border-b border-line text-left">
                  <th scope="col" className="sticky left-0 bg-white px-5 py-3 text-[11.5px] font-bold uppercase tracking-[0.08em] text-muted">{t('admin.staff.permission')}</th>
                  {db.staffRoles.map((r) => (
                    <th key={r.id} scope="col" className="px-3 py-3 text-center">
                      <p className="font-bold text-forest">{l(r.name)}</p>
                      <p className="text-[11px] font-normal text-muted">{t('admin.staff.members', { count: db.users.filter((u) => u.staffRoleId === r.id).length })}</p>
                      {!r.system && (
                        <div className="mt-1 flex justify-center gap-1">
                          <button type="button" onClick={() => setRole({ ...r })} className="rounded-full p-1 hover:bg-sand" aria-label={t('common.edit')}><Pencil className="size-3.5" /></button>
                          <button type="button" onClick={() => setDel({ kind: 'role', id: r.id, name: l(r.name) })} className="rounded-full p-1 text-danger hover:bg-sand" aria-label={t('common.delete')}><Trash2 className="size-3.5" /></button>
                        </div>
                      )}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {ALL_PERMISSIONS.map((perm) => (
                  <tr key={perm}>
                    <th scope="row" className="sticky left-0 bg-white px-5 py-2.5 text-left font-semibold">{t(`admin.permissions.${perm}`)}</th>
                    {db.staffRoles.map((r) => (
                      <td key={r.id} className="px-3 py-2.5 text-center">
                        <input type="checkbox" className="size-4 accent-forest" checked={r.permissions.includes(perm)} disabled={r.system} aria-label={`${l(r.name)} — ${t(`admin.permissions.${perm}`)}`}
                          onChange={async () => { await adminService.saveRole({ ...r, permissions: r.permissions.includes(perm) ? r.permissions.filter((p) => p !== perm) : [...r.permissions, perm] }); toast.success(t('admin.saved')); }} />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="px-5 py-3 text-[12.5px] text-muted">{t('admin.staff.systemNote')}</p>
        </Card>
      )}
      <Modal open={!!edit} onClose={() => setEdit(null)} title={edit?.id ? t('admin.staff.edit') : t('admin.staff.new')} footer={<><Button variant="ghost" onClick={() => setEdit(null)}>{t('common.cancel')}</Button><Button type="submit" form="staff-form">{t('common.save')}</Button></>}>
        {edit && (
          <form id="staff-form" onSubmit={saveStaff} noValidate className="grid gap-4 sm:grid-cols-2">
            <Input label={t('common.fullName')} value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} error={errors.name} required />
            <Input label={t('common.email')} type="email" value={edit.email} onChange={(e) => setEdit({ ...edit, email: e.target.value })} error={errors.email} required />
            <Input label={t('common.phone')} value={edit.phone} onChange={(e) => setEdit({ ...edit, phone: e.target.value })} error={errors.phone} required />
            <Select label={t('admin.staff.role')} value={edit.staffRoleId} onChange={(e) => setEdit({ ...edit, staffRoleId: e.target.value })} options={db.staffRoles.map((r) => ({ value: r.id, label: l(r.name) }))} />
            <Input label={edit.id ? t('admin.staff.newPassword') : t('auth.password')} type="password" value={edit.password} onChange={(e) => setEdit({ ...edit, password: e.target.value })} error={errors.password} hint={edit.id ? t('admin.staff.passwordHint') : undefined} autoComplete="new-password" />
            <Select label={t('admin.col.status')} value={edit.status} onChange={(e) => setEdit({ ...edit, status: e.target.value as User['status'] })} options={[{ value: 'active', label: t('admin.customers.active') }, { value: 'blocked', label: t('admin.customers.blocked') }]} />
          </form>
        )}
      </Modal>
      <Modal open={!!role} onClose={() => setRole(null)} title={role?.id ? t('admin.staff.editRole') : t('admin.staff.newRole')} footer={<><Button variant="ghost" onClick={() => setRole(null)}>{t('common.cancel')}</Button><Button type="submit" form="role-form">{t('common.save')}</Button></>}>
        {role && (
          <form id="role-form" onSubmit={saveRole} className="space-y-4">
            <LocalizedInput label={t('admin.staff.roleName')} value={role.name} onChange={(v) => setRole({ ...role, name: v })} />
            <div className="grid grid-cols-2 gap-2">
              {ALL_PERMISSIONS.map((p: Permission) => (
                <label key={p} className="flex items-center gap-2 text-[13.5px]">
                  <input type="checkbox" className="size-4 accent-forest" checked={role.permissions.includes(p)} onChange={() => setRole({ ...role, permissions: role.permissions.includes(p) ? role.permissions.filter((x) => x !== p) : [...role.permissions, p] })} />
                  {t(`admin.permissions.${p}`)}
                </label>
              ))}
            </div>
          </form>
        )}
      </Modal>
      <ConfirmDialog open={!!del} onClose={() => setDel(null)} title={t('admin.confirmDelete')} message={t('admin.confirmDeleteText', { name: del?.name ?? '' })} confirmLabel={t('common.delete')} onConfirm={remove} />
    </>
  );
}

/* ───────────────────────── Settings ───────────────────────── */
export function AdminSettings() {
  const { t } = useI18n();
  const db = useData();
  const toast = useToast();
  useTitle(t('admin.nav.settings'));
  const [s, setS] = useState<StoreSettings>(db.settings);
  const [confirmReset, setConfirmReset] = useState(false);
  const [errors, setErrors] = useState<Errors<Record<string, string>>>({});

  const save = async (e: FormEvent) => {
    e.preventDefault();
    const errs = validate({ storeName: s.storeName, phone: s.phone, email: s.email }, { storeName: [rules.required], phone: [rules.required, rules.phone], email: [rules.required, rules.email] });
    setErrors(errs);
    if (hasErrors(errs)) return;
    if ([s.loyalty.pointsPerTmt, s.loyalty.pointValue, s.loyalty.welcomeBonus, s.loyalty.maxRedeemPercent, s.lowStockThreshold, s.sameDayCutoffHours].some((n) => Number.isNaN(n) || n < 0)) return toast.error(t('validation.number'));
    await adminService.saveSettings(s);
    toast.success(t('admin.settings.saved'));
  };
  const loyalty = (k: keyof StoreSettings['loyalty']) => (e: { target: { value: string } }) => setS({ ...s, loyalty: { ...s.loyalty, [k]: Number(e.target.value) } });

  return (
    <>
      <AdminPageHeader title={t('admin.nav.settings')} text={t('admin.settings.text')} actions={<Button type="submit" form="settings-form">{t('common.save')}</Button>} />
      <form id="settings-form" onSubmit={save} noValidate className="grid gap-5 xl:grid-cols-2">
        <Card title={t('admin.settings.store')}>
          <div className="grid gap-4 sm:grid-cols-2">
            <Input label={t('admin.settings.storeName')} value={s.storeName} onChange={(e) => setS({ ...s, storeName: e.target.value })} error={errors.storeName} required />
            <Input label={t('common.phone')} value={s.phone} onChange={(e) => setS({ ...s, phone: e.target.value })} error={errors.phone} required />
            <Input label={t('common.email')} value={s.email} onChange={(e) => setS({ ...s, email: e.target.value })} error={errors.email} wrapperClassName="sm:col-span-2" required />
          </div>
          <div className="mt-4 space-y-4">
            <LocalizedInput label={t('contact.address')} value={s.address} onChange={(v) => setS({ ...s, address: v })} />
            <LocalizedInput label={t('contact.hours')} value={s.workingHours} onChange={(v) => setS({ ...s, workingHours: v })} />
          </div>
        </Card>
        <Card title={t('admin.settings.announcement')}>
          <LocalizedInput label={t('admin.settings.announcementText')} value={s.announcement} onChange={(v) => setS({ ...s, announcement: v })} multiline />
          <p className="mt-2 text-[12.5px] text-muted">{t('admin.settings.announcementHint')}</p>
        </Card>
        <Card title={t('loyalty.title')}>
          <div className="grid gap-4 sm:grid-cols-2">
            <Input label={t('admin.settings.pointsPerTmt')} type="number" step="0.1" value={String(s.loyalty.pointsPerTmt)} onChange={loyalty('pointsPerTmt')} />
            <Input label={t('admin.settings.pointValue')} type="number" step="0.01" value={String(s.loyalty.pointValue)} onChange={loyalty('pointValue')} />
            <Input label={t('admin.settings.welcomeBonus')} type="number" value={String(s.loyalty.welcomeBonus)} onChange={loyalty('welcomeBonus')} />
            <Input label={t('admin.settings.maxRedeem')} type="number" value={String(s.loyalty.maxRedeemPercent)} onChange={loyalty('maxRedeemPercent')} />
          </div>
        </Card>
        <Card title={t('admin.settings.operations')}>
          <div className="grid gap-4 sm:grid-cols-2">
            <Input label={t('admin.settings.lowStock')} type="number" value={String(s.lowStockThreshold)} onChange={(e) => setS({ ...s, lowStockThreshold: Number(e.target.value) })} />
            <Input label={t('admin.settings.cutoff')} type="number" value={String(s.sameDayCutoffHours)} onChange={(e) => setS({ ...s, sameDayCutoffHours: Number(e.target.value) })} />
          </div>
          <div className="mt-6 rounded-2xl border border-danger/30 bg-danger/5 p-4">
            <p className="text-[13.5px] font-semibold text-danger">{t('admin.settings.resetTitle')}</p>
            <p className="mt-1 text-[12.5px] text-muted">{t('admin.settings.resetText')}</p>
            <Button size="sm" variant="outline" className="mt-3 text-danger" icon={<RotateCcw className="size-3.5" />} onClick={() => setConfirmReset(true)}>{t('admin.settings.reset')}</Button>
          </div>
        </Card>
      </form>
      <ConfirmDialog open={confirmReset} onClose={() => setConfirmReset(false)} title={t('admin.settings.resetTitle')} message={t('admin.settings.resetConfirm')} confirmLabel={t('admin.settings.reset')}
        onConfirm={async () => { await adminService.resetStoreData(); setConfirmReset(false); window.location.reload(); }} />
    </>
  );
}

