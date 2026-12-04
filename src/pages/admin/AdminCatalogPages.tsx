import { useMemo, useState, type FormEvent } from 'react';
import { ArrowDownUp, Pencil, Plus, Trash2 } from 'lucide-react';
import type { Brand, Category, InventoryMovement, Product, Supplier } from '@/types';
import { LANGS, useI18n } from '@/i18n';
import { useData } from '@/context/DataContext';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { useCatalog } from '@/hooks/useCatalog';
import { useTitle } from '@/hooks';
import { catalogService } from '@/services/catalog.service';
import { adminService } from '@/services/admin.service';
import { ApiError } from '@/services/http';
import { normalize, stockState } from '@/features/catalog';
import { cn } from '@/utils/misc';
import { hasErrors, rules, validate, type Errors } from '@/utils/validation';
import { AdminPageHeader, Card, DataTable, FilterSelect, Pager, SearchInput, Toggle, usePaged } from '@/components/admin/AdminUI';
import { Badge, Segmented, Stars } from '@/components/ui/Display';
import { Button } from '@/components/ui/Button';
import { Checkbox, Input, Select } from '@/components/ui/Form';
import { ConfirmDialog, Modal } from '@/components/ui/Overlay';
import { LocalizedInput } from './AdminProducts';

/* ───────────────────────── Categories & brands ───────────────────────── */
export function AdminCatalogSetup() {
  const { t, tx, l } = useI18n();
  const db = useData();
  const toast = useToast();
  const { countByCategory } = useCatalog();
  useTitle(t('admin.nav.catalog'));
  const [tab, setTab] = useState<'categories' | 'brands'>('categories');
  const [cat, setCat] = useState<(Omit<Category, 'id' | 'slug'> & { id?: string }) | null>(null);
  const [brand, setBrand] = useState<(Omit<Brand, 'id' | 'slug'> & { id?: string }) | null>(null);
  const [del, setDel] = useState<{ kind: 'cat' | 'brand'; id: string; name: string } | null>(null);
  const [err, setErr] = useState('');
  const blank = { tk: '', ru: '', en: '' };
  const complete = (v: Record<string, string>) => LANGS.every((x) => v[x.code]?.trim());

  const saveCat = async (e: FormEvent) => {
    e.preventDefault();
    if (!cat || !complete(cat.name) || !complete(cat.description) || !cat.image.trim()) return setErr(t('admin.products.allLanguages'));
    await catalogService.saveCategory(cat);
    setCat(null);
    toast.success(t('admin.saved'));
  };
  const saveBrand = async (e: FormEvent) => {
    e.preventDefault();
    if (!brand || !brand.name.trim() || !complete(brand.origin) || !complete(brand.description)) return setErr(t('admin.products.allLanguages'));
    await catalogService.saveBrand(brand);
    setBrand(null);
    toast.success(t('admin.saved'));
  };
  const remove = async () => {
    if (!del) return;
    try {
      if (del.kind === 'cat') await catalogService.deleteCategory(del.id);
      else await catalogService.deleteBrand(del.id);
      toast.info(t('admin.deleted'));
    } catch (e) {
      toast.error(tx(e instanceof ApiError ? e.key : 'errors.generic'));
    }
    setDel(null);
  };

  return (
    <>
      <AdminPageHeader title={t('admin.nav.catalog')} text={t('admin.catalog.text')}
        actions={<Button icon={<Plus className="size-4" />} onClick={() => { setErr(''); if (tab === 'categories') setCat({ name: { ...blank }, description: { ...blank }, storage: { ...blank }, image: 'images/categories/fruits.webp', sortOrder: db.categories.length + 1 }); else setBrand({ name: '', origin: { ...blank }, description: { ...blank }, featured: false }); }}>{tab === 'categories' ? t('admin.catalog.newCategory') : t('admin.catalog.newBrand')}</Button>} />
      <Segmented className="mb-5" value={tab} onChange={setTab} options={[{ value: 'categories', label: `${t('nav.categories')} (${db.categories.length})` }, { value: 'brands', label: `${t('shop.brands')} (${db.brands.length})` }]} />
      {tab === 'categories' ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {[...db.categories].sort((a, b) => a.sortOrder - b.sortOrder).map((c) => (
            <div key={c.id} className="flex gap-4 rounded-[22px] border border-line bg-white p-4">
              <img src={c.image} alt="" className="size-20 shrink-0 rounded-2xl object-cover" />
              <div className="min-w-0 flex-1">
                <p className="font-bold text-forest">{l(c.name)}</p>
                <p className="text-[12.5px] text-muted">{t('catalog.productsCount', { count: countByCategory.get(c.id) ?? 0 })} · #{c.sortOrder}</p>
                <div className="mt-2 flex gap-1">
                  <button type="button" onClick={() => { setErr(''); setCat({ ...c }); }} className="rounded-full p-2 hover:bg-sand" aria-label={t('common.edit')}><Pencil className="size-4" /></button>
                  <button type="button" onClick={() => setDel({ kind: 'cat', id: c.id, name: l(c.name) })} className="rounded-full p-2 text-danger hover:bg-sand" aria-label={t('common.delete')}><Trash2 className="size-4" /></button>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <Card padded={false}>
          <DataTable rows={db.brands} rowKey={(b) => b.id} columns={[
            { key: 'n', header: t('admin.col.brand'), cell: (b) => <span className="font-semibold">{b.name}</span> },
            { key: 'o', header: t('product.origin'), cell: (b) => l(b.origin) },
            { key: 'c', header: t('admin.nav.products'), align: 'right', cell: (b) => db.products.filter((p) => p.brandId === b.id).length },
            { key: 'f', header: t('admin.catalog.featured'), align: 'center', cell: (b) => <Toggle checked={b.featured} label={t('admin.catalog.featured')} onChange={async (v) => { await catalogService.saveBrand({ ...b, featured: v }); toast.success(t('admin.saved')); }} /> },
            { key: 'a', header: '', align: 'right', cell: (b) => (
              <div className="flex justify-end gap-1">
                <button type="button" onClick={() => { setErr(''); setBrand({ ...b }); }} className="rounded-full p-2 hover:bg-sand" aria-label={t('common.edit')}><Pencil className="size-4" /></button>
                <button type="button" onClick={() => setDel({ kind: 'brand', id: b.id, name: b.name })} className="rounded-full p-2 text-danger hover:bg-sand" aria-label={t('common.delete')}><Trash2 className="size-4" /></button>
              </div>) },
          ]} />
        </Card>
      )}

      <Modal open={!!cat} onClose={() => setCat(null)} size="lg" title={cat?.id ? t('admin.catalog.editCategory') : t('admin.catalog.newCategory')} footer={<><Button variant="ghost" onClick={() => setCat(null)}>{t('common.cancel')}</Button><Button type="submit" form="cat-form">{t('common.save')}</Button></>}>
        {cat && (
          <form id="cat-form" onSubmit={saveCat} className="space-y-4">
            {err && <p className="rounded-xl bg-danger/10 px-4 py-2 text-[13px] text-danger">{err}</p>}
            <LocalizedInput label={t('admin.products.name')} value={cat.name} onChange={(v) => setCat({ ...cat, name: v })} />
            <LocalizedInput label={t('admin.products.description')} value={cat.description} onChange={(v) => setCat({ ...cat, description: v })} multiline />
            <LocalizedInput label={t('product.storage')} value={cat.storage} onChange={(v) => setCat({ ...cat, storage: v })} multiline />
            <div className="grid gap-4 sm:grid-cols-[1fr_140px]">
              <Select label={t('admin.catalog.image')} value={cat.image} onChange={(e) => setCat({ ...cat, image: e.target.value })} options={[...new Set([...db.categories.map((c) => c.image), cat.image])].map((src) => ({ value: src, label: src.split('/').pop() ?? src }))} />
              <Input label={t('admin.catalog.order')} type="number" value={String(cat.sortOrder)} onChange={(e) => setCat({ ...cat, sortOrder: Number(e.target.value) || 0 })} />
            </div>
            <img src={cat.image} alt="" className="h-32 w-full rounded-2xl object-cover" />
          </form>
        )}
      </Modal>
      <Modal open={!!brand} onClose={() => setBrand(null)} title={brand?.id ? t('admin.catalog.editBrand') : t('admin.catalog.newBrand')} footer={<><Button variant="ghost" onClick={() => setBrand(null)}>{t('common.cancel')}</Button><Button type="submit" form="brand-form">{t('common.save')}</Button></>}>
        {brand && (
          <form id="brand-form" onSubmit={saveBrand} className="space-y-4">
            {err && <p className="rounded-xl bg-danger/10 px-4 py-2 text-[13px] text-danger">{err}</p>}
            <Input label={t('admin.col.brand')} value={brand.name} onChange={(e) => setBrand({ ...brand, name: e.target.value })} required />
            <LocalizedInput label={t('product.origin')} value={brand.origin} onChange={(v) => setBrand({ ...brand, origin: v })} />
            <LocalizedInput label={t('admin.products.description')} value={brand.description} onChange={(v) => setBrand({ ...brand, description: v })} multiline />
            <Checkbox label={t('admin.catalog.featured')} checked={brand.featured} onChange={(e) => setBrand({ ...brand, featured: e.target.checked })} />
          </form>
        )}
      </Modal>
      <ConfirmDialog open={!!del} onClose={() => setDel(null)} title={t('admin.confirmDelete')} message={t('admin.confirmDeleteText', { name: del?.name ?? '' })} confirmLabel={t('common.delete')} onConfirm={remove} />
    </>
  );
}

/* ───────────────────────── Inventory ───────────────────────── */
export function AdminInventory() {
  const { t, l, date } = useI18n();
  const db = useData();
  const { user } = useAuth();
  const toast = useToast();
  const { productById } = useCatalog();
  useTitle(t('admin.nav.inventory'));
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [adjust, setAdjust] = useState<Product | null>(null);
  const [form, setForm] = useState({ delta: '', reason: 'restock' as InventoryMovement['reason'], note: '' });
  const [error, setError] = useState('');

  const rows = useMemo(() => db.products.filter((p) => (filter === 'all' || stockState(p) === filter) && (!q || (Object.values(p.name) as string[]).some((n) => normalize(n).includes(normalize(q))) || p.sku.toLowerCase().includes(q.toLowerCase()))).sort((a, b) => a.stock - a.lowStockThreshold - (b.stock - b.lowStockThreshold)), [db.products, q, filter]);
  const paged = usePaged(rows, page);
  const totalUnits = db.products.reduce((s, p) => s + p.stock, 0);
  const value = db.products.reduce((s, p) => s + p.stock * p.price, 0);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const n = Math.trunc(Number(form.delta));
    if (!form.delta || Number.isNaN(n) || n === 0) return setError(t('admin.inventory.deltaError'));
    const signed = form.reason === 'restock' || form.reason === 'return' ? Math.abs(n) : form.reason === 'adjustment' ? n : -Math.abs(n);
    await catalogService.adjustStock(adjust!.id, signed, form.reason, form.note || undefined, user?.id);
    toast.success(t('admin.inventory.updated', { name: l(adjust!.name) }));
    setAdjust(null);
  };

  return (
    <>
      <AdminPageHeader title={t('admin.nav.inventory')} text={t('admin.inventory.text')} />
      <div className="mb-5 grid gap-4 sm:grid-cols-4">
        {[[t('admin.inventory.units'), totalUnits.toLocaleString()], [t('admin.inventory.value'), `${Math.round(value).toLocaleString()} TMT`], [t('stock.low'), db.products.filter((p) => stockState(p) === 'low').length], [t('stock.out'), db.products.filter((p) => p.stock === 0).length]].map(([k, v]) => (
          <div key={String(k)} className="rounded-[22px] border border-line bg-white p-5"><p className="text-[13px] text-muted">{k}</p><p className="mt-2 text-2xl font-bold text-forest">{v}</p></div>
        ))}
      </div>
      <div className="grid gap-5 xl:grid-cols-[1.6fr_1fr]">
        <Card padded={false}>
          <div className="flex flex-wrap gap-2 p-4">
            <SearchInput value={q} onChange={(v) => { setQ(v); setPage(1); }} placeholder={t('admin.products.search')} />
            <FilterSelect label={t('admin.col.status')} value={filter} onChange={(v) => { setFilter(v); setPage(1); }} options={[{ value: 'all', label: t('admin.allStatuses') }, { value: 'in', label: t('stock.in') }, { value: 'low', label: t('stock.low') }, { value: 'out', label: t('stock.out') }]} />
          </div>
          <DataTable rows={paged.slice} rowKey={(p) => p.id} columns={[
            { key: 'p', header: t('admin.col.product'), cell: (p) => <div className="flex items-center gap-3"><img src={p.images[0]} alt="" className="size-10 rounded-lg object-cover" /><div><p className="max-w-56 truncate font-semibold">{l(p.name)}</p><p className="text-[12px] text-muted">{p.sku} · {db.suppliers.find((s) => s.id === p.supplierId)?.name ?? '—'}</p></div></div> },
            { key: 's', header: t('admin.col.stock'), align: 'right', cell: (p) => <span className="font-bold tabular-nums">{p.stock}</span> },
            { key: 'th', header: t('admin.products.threshold'), align: 'right', cell: (p) => <span className="text-muted">{p.lowStockThreshold}</span> },
            { key: 'st', header: t('admin.col.status'), cell: (p) => { const s = stockState(p); return <Badge tone={s === 'in' ? 'success' : s === 'low' ? 'orange' : 'danger'}>{t(`stock.${s}`)}</Badge>; } },
            { key: 'a', header: '', align: 'right', cell: (p) => <Button size="sm" variant="outline" icon={<ArrowDownUp className="size-3.5" />} onClick={() => { setError(''); setForm({ delta: '', reason: 'restock', note: '' }); setAdjust(p); }}>{t('admin.inventory.adjust')}</Button> },
          ]} />
          <Pager page={paged.page} pages={paged.pages} onChange={setPage} />
        </Card>
        <Card title={t('admin.inventory.movements')}>
          <ul className="max-h-[640px] divide-y divide-line overflow-y-auto">
            {db.inventoryLog.slice(0, 60).map((m) => (
              <li key={m.id} className="flex items-center justify-between gap-3 py-2.5 text-[13px]">
                <div className="min-w-0">
                  <p className="truncate font-semibold">{l(productById.get(m.productId)?.name) || m.productId}</p>
                  <p className="text-[12px] text-muted">{t(`admin.inventory.reason.${m.reason}`)}{m.note ? ` · ${m.note}` : ''} · {date(m.at, 'dateTime')}</p>
                </div>
                <span className={cn('font-bold tabular-nums', m.delta >= 0 ? 'text-success' : 'text-danger')}>{m.delta > 0 ? '+' : ''}{m.delta}</span>
              </li>
            ))}
          </ul>
        </Card>
      </div>
      <Modal open={!!adjust} onClose={() => setAdjust(null)} size="sm" title={t('admin.inventory.adjust')} description={adjust ? `${l(adjust.name)} · ${t('admin.inventory.current', { count: adjust.stock })}` : undefined}
        footer={<><Button variant="ghost" onClick={() => setAdjust(null)}>{t('common.cancel')}</Button><Button type="submit" form="adjust-form">{t('common.save')}</Button></>}>
        <form id="adjust-form" onSubmit={submit} className="space-y-4">
          <Select label={t('admin.inventory.reasonLabel')} value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value as InventoryMovement['reason'] })} options={(['restock', 'return', 'writeoff', 'adjustment'] as const).map((r) => ({ value: r, label: t(`admin.inventory.reason.${r}`) }))} />
          <Input label={t('admin.inventory.quantity')} type="number" value={form.delta} onChange={(e) => setForm({ ...form, delta: e.target.value })} hint={form.reason === 'adjustment' ? t('admin.inventory.adjustHint') : undefined} error={error ? { key: 'validation.custom', params: { message: error } } : null} required />
          <Input label={t('admin.inventory.note')} value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} />
        </form>
      </Modal>
    </>
  );
}

/* ───────────────────────── Suppliers ───────────────────────── */
type SupplierForm = { id?: string; name: string; contact: string; phone: string; email: string; address: string; leadTimeDays: string; rating: string; categoryIds: string[]; status: Supplier['status'] };

export function AdminSuppliers() {
  const { t, l } = useI18n();
  const db = useData();
  const toast = useToast();
  useTitle(t('admin.nav.suppliers'));
  const [q, setQ] = useState('');
  const [edit, setEdit] = useState<SupplierForm | null>(null);
  const [errors, setErrors] = useState<Errors<Record<string, string>>>({});
  const [del, setDel] = useState<Supplier | null>(null);
  const rows = db.suppliers.filter((s) => !q || normalize(`${s.name} ${s.contact} ${s.email}`).includes(normalize(q)));

  const save = async (e: FormEvent) => {
    e.preventDefault();
    if (!edit) return;
    const v = { name: edit.name, contact: edit.contact, phone: edit.phone, email: edit.email, leadTimeDays: edit.leadTimeDays };
    const errs = validate(v, { name: [rules.required], contact: [rules.required], phone: [rules.required, rules.phone], email: [rules.required, rules.email], leadTimeDays: [rules.required, rules.number] });
    setErrors(errs);
    if (hasErrors(errs)) return;
    await adminService.saveSupplier({ ...edit, leadTimeDays: Number(edit.leadTimeDays), rating: Math.min(5, Math.max(0, Number(edit.rating) || 0)) });
    setEdit(null);
    toast.success(t('admin.saved'));
  };

  return (
    <>
      <AdminPageHeader title={t('admin.nav.suppliers')} text={t('admin.suppliers.text')} actions={<Button icon={<Plus className="size-4" />} onClick={() => { setErrors({}); setEdit({ name: '', contact: '', phone: '', email: '', address: '', leadTimeDays: '2', rating: '5', categoryIds: [], status: 'active' }); }}>{t('admin.suppliers.new')}</Button>} />
      <Card padded={false}>
        <div className="p-4"><SearchInput value={q} onChange={setQ} placeholder={t('admin.suppliers.search')} /></div>
        <DataTable rows={rows} rowKey={(s) => s.id} columns={[
          { key: 'n', header: t('admin.suppliers.name'), cell: (s) => <div><p className="font-semibold">{s.name}</p><p className="text-[12px] text-muted">{s.address}</p></div> },
          { key: 'c', header: t('admin.suppliers.contact'), cell: (s) => <div className="text-[13px]"><p>{s.contact}</p><a href={`mailto:${s.email}`} className="text-muted hover:underline">{s.email}</a><p className="text-muted">{s.phone}</p></div> },
          { key: 'cat', header: t('nav.categories'), cell: (s) => <div className="flex max-w-56 flex-wrap gap-1">{s.categoryIds.map((id) => <Badge key={id} tone="sage">{l(db.categories.find((c) => c.id === id)?.name)}</Badge>)}</div> },
          { key: 'p', header: t('admin.nav.products'), align: 'right', cell: (s) => db.products.filter((p) => p.supplierId === s.id).length },
          { key: 'l', header: t('admin.suppliers.lead'), align: 'right', cell: (s) => t('product.days', { count: s.leadTimeDays }) },
          { key: 'r', header: t('admin.suppliers.rating'), cell: (s) => <Stars value={s.rating} size={12} /> },
          { key: 'st', header: t('admin.col.status'), cell: (s) => <Badge tone={s.status === 'active' ? 'success' : 'muted'}>{t(`admin.suppliers.${s.status}`)}</Badge> },
          { key: 'a', header: '', align: 'right', cell: (s) => (
            <div className="flex justify-end gap-1">
              <button type="button" onClick={() => { setErrors({}); setEdit({ ...s, leadTimeDays: String(s.leadTimeDays), rating: String(s.rating) }); }} className="rounded-full p-2 hover:bg-sand" aria-label={t('common.edit')}><Pencil className="size-4" /></button>
              <button type="button" onClick={() => setDel(s)} className="rounded-full p-2 text-danger hover:bg-sand" aria-label={t('common.delete')}><Trash2 className="size-4" /></button>
            </div>) },
        ]} />
      </Card>
      <Modal open={!!edit} onClose={() => setEdit(null)} size="lg" title={edit?.id ? t('admin.suppliers.edit') : t('admin.suppliers.new')} footer={<><Button variant="ghost" onClick={() => setEdit(null)}>{t('common.cancel')}</Button><Button type="submit" form="sup-form">{t('common.save')}</Button></>}>
        {edit && (
          <form id="sup-form" onSubmit={save} noValidate className="grid gap-4 sm:grid-cols-2">
            <Input label={t('admin.suppliers.name')} value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} error={errors.name} required />
            <Input label={t('admin.suppliers.contact')} value={edit.contact} onChange={(e) => setEdit({ ...edit, contact: e.target.value })} error={errors.contact} required />
            <Input label={t('common.phone')} value={edit.phone} onChange={(e) => setEdit({ ...edit, phone: e.target.value })} error={errors.phone} required />
            <Input label={t('common.email')} value={edit.email} onChange={(e) => setEdit({ ...edit, email: e.target.value })} error={errors.email} required />
            <Input label={t('contact.address')} value={edit.address} onChange={(e) => setEdit({ ...edit, address: e.target.value })} wrapperClassName="sm:col-span-2" />
            <Input label={t('admin.suppliers.leadDays')} type="number" value={edit.leadTimeDays} onChange={(e) => setEdit({ ...edit, leadTimeDays: e.target.value })} error={errors.leadTimeDays} />
            <Input label={t('admin.suppliers.rating')} type="number" step="0.1" min="0" max="5" value={edit.rating} onChange={(e) => setEdit({ ...edit, rating: e.target.value })} />
            <Select label={t('admin.col.status')} value={edit.status} onChange={(e) => setEdit({ ...edit, status: e.target.value as Supplier['status'] })} options={[{ value: 'active', label: t('admin.suppliers.active') }, { value: 'paused', label: t('admin.suppliers.paused') }]} />
            <div className="sm:col-span-2">
              <p className="mb-2 text-[13px] font-semibold">{t('nav.categories')}</p>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {db.categories.map((c) => <Checkbox key={c.id} label={l(c.name)} checked={edit.categoryIds.includes(c.id)} onChange={() => setEdit({ ...edit, categoryIds: edit.categoryIds.includes(c.id) ? edit.categoryIds.filter((x) => x !== c.id) : [...edit.categoryIds, c.id] })} />)}
              </div>
            </div>
          </form>
        )}
      </Modal>
      <ConfirmDialog open={!!del} onClose={() => setDel(null)} title={t('admin.confirmDelete')} message={t('admin.confirmDeleteText', { name: del?.name ?? '' })} confirmLabel={t('common.delete')} onConfirm={async () => { await adminService.deleteSupplier(del!.id); setDel(null); toast.info(t('admin.deleted')); }} />
    </>
  );
}
