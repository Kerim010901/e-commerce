import { useMemo, useRef, useState, type FormEvent } from 'react';
import { Copy, ImagePlus, Link2, Pencil, Plus, Star, Trash2, Upload } from 'lucide-react';
import type { Lang, LocalizedText, Product, ProductTag, Season, Unit } from '@/types';
import { LANGS, useI18n } from '@/i18n';
import { useData } from '@/context/DataContext';
import { useToast } from '@/context/ToastContext';
import { useCatalog } from '@/hooks/useCatalog';
import { useTitle } from '@/hooks';
import { catalogService, type ProductInput } from '@/services/catalog.service';
import { ApiError } from '@/services/http';
import { finalPrice, normalize, stockState } from '@/features/catalog';
import { cn, fileToDataUrl } from '@/utils/misc';
import { AdminPageHeader, Card, DataTable, FilterSelect, Pager, SearchInput, usePaged } from '@/components/admin/AdminUI';
import { Badge } from '@/components/ui/Display';
import { Button } from '@/components/ui/Button';
import { Checkbox, Input, Select } from '@/components/ui/Form';
import { ConfirmDialog, Modal } from '@/components/ui/Overlay';

const emptyText = (): LocalizedText => ({ tk: '', ru: '', en: '' });

/** Three-language text input with TM / RU / EN tabs; flags missing translations. */
export function LocalizedInput({ label, value, onChange, multiline, error }: { label: string; value: LocalizedText; onChange: (v: LocalizedText) => void; multiline?: boolean; error?: string }) {
  const [lang, setLang] = useState<Lang>('tk');
  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between gap-2">
        <span className="text-[13px] font-semibold">{label}<span className="ml-0.5 text-orange-700">*</span></span>
        <div className="flex gap-1 rounded-full bg-sand p-0.5">
          {LANGS.map((x) => (
            <button key={x.code} type="button" onClick={() => setLang(x.code)} className={cn('relative rounded-full px-2.5 py-0.5 text-[11px] font-bold', lang === x.code ? 'bg-forest text-cream' : 'text-forest')}>
              {x.short}
              {!value[x.code].trim() && <span className="absolute -right-0.5 -top-0.5 size-1.5 rounded-full bg-danger" />}
            </button>
          ))}
        </div>
      </div>
      {multiline ? (
        <textarea rows={3} value={value[lang]} onChange={(e) => onChange({ ...value, [lang]: e.target.value })} aria-label={`${label} (${lang})`} className="w-full rounded-xl border border-line bg-white px-4 py-3 text-[14.5px] outline-none focus:border-forest" />
      ) : (
        <input value={value[lang]} onChange={(e) => onChange({ ...value, [lang]: e.target.value })} aria-label={`${label} (${lang})`} className="h-12 w-full rounded-xl border border-line bg-white px-4 text-[14.5px] outline-none focus:border-forest" />
      )}
      {error && <p className="mt-1 text-[12.5px] font-medium text-danger">{error}</p>}
    </div>
  );
}

const UNITS: Unit[] = ['kg', 'g', 'l', 'ml', 'pcs'];
const TAGS: ProductTag[] = ['organic', 'local', 'vegan', 'glutenFree', 'farm', 'new'];
const SEASONS: Season[] = ['winter', 'spring', 'summer', 'autumn'];

type Draft = Omit<ProductInput, 'price' | 'stock' | 'unitSize' | 'discountPercent' | 'lowStockThreshold' | 'shelfLifeDays'> & {
  price: string; stock: string; unitSize: string; discountPercent: string; lowStockThreshold: string; shelfLifeDays: string;
};

function toDraft(p: Product | null, defaults: { categoryId: string; brandId: string }): Draft {
  if (!p) {
    return {
      name: emptyText(), description: emptyText(), origin: { tk: 'Türkmenistan', ru: 'Туркменистан', en: 'Turkmenistan' },
      categoryId: defaults.categoryId, brandId: defaults.brandId, supplierId: undefined, images: [], price: '', discountPercent: '',
      unit: 'kg', unitSize: '1', stock: '0', lowStockThreshold: '10', shelfLifeDays: '7', tags: [], seasons: [], status: 'active',
    };
  }
  return {
    ...p, price: String(p.price), stock: String(p.stock), unitSize: String(p.unitSize), discountPercent: p.discountPercent ? String(p.discountPercent) : '',
    lowStockThreshold: String(p.lowStockThreshold), shelfLifeDays: String(p.shelfLifeDays),
  };
}

function ProductForm({ product, onClose }: { product: Product | null; onClose: () => void }) {
  const { t, tx, l } = useI18n();
  const db = useData();
  const toast = useToast();
  const [d, setD] = useState<Draft>(() => toDraft(product, { categoryId: db.categories[0]?.id ?? '', brandId: db.brands[0]?.id ?? '' }));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [url, setUrl] = useState('');
  const [library, setLibrary] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setD((x) => ({ ...x, [k]: v }));
  const libraryImages = useMemo(() => [...new Set(db.products.flatMap((p) => p.images).filter((s) => !s.startsWith('data:')))], [db.products]);

  const addImage = (src: string) => {
    if (d.images.includes(src)) return;
    set('images', [...d.images, src]);
  };
  const onFiles = async (files: FileList | null) => {
    for (const f of Array.from(files ?? [])) {
      if (!f.type.startsWith('image/')) { toast.error(t('admin.products.notImage')); continue; }
      if (f.size > 8 * 1024 * 1024) { toast.error(t('admin.products.tooLarge')); continue; }
      try {
        addImage(await fileToDataUrl(f));
      } catch {
        toast.error(t('errors.generic'));
      }
    }
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    const req = t('validation.required');
    if (LANGS.some((x) => !d.name[x.code].trim())) errs.name = t('admin.products.allLanguages');
    if (LANGS.some((x) => !d.description[x.code].trim())) errs.description = t('admin.products.allLanguages');
    const num = (k: keyof Draft, min = 0, allowEmpty = false) => {
      const v = String(d[k]);
      if (allowEmpty && v === '') return;
      if (v === '' || Number.isNaN(Number(v)) || Number(v) < min) errs[k] = v === '' ? req : t('validation.number');
    };
    num('price', 0.01); num('stock'); num('unitSize', 0.01); num('lowStockThreshold'); num('shelfLifeDays', 1); num('discountPercent', 0, true);
    if (d.discountPercent && Number(d.discountPercent) > 90) errs.discountPercent = t('admin.products.maxDiscount');
    if (!d.images.length) errs.images = t('admin.products.imageRequired');
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setBusy(true);
    try {
      await catalogService.saveProduct({
        ...d,
        price: Number(d.price), stock: Math.floor(Number(d.stock)), unitSize: Number(d.unitSize),
        discountPercent: d.discountPercent ? Number(d.discountPercent) : undefined,
        lowStockThreshold: Math.floor(Number(d.lowStockThreshold)), shelfLifeDays: Math.floor(Number(d.shelfLifeDays)),
      });
      toast.success(product ? t('admin.products.updated') : t('admin.products.created'));
      onClose();
    } catch (err) {
      toast.error(tx(err instanceof ApiError ? err.key : 'errors.storage'));
    } finally {
      setBusy(false);
    }
  };

  const err = (k: string) => (errors[k] ? { key: 'validation.custom' as const, params: { message: errors[k] } } : null);
  const msg = (k: string) => errors[k] && <p className="mt-1 text-[12.5px] font-medium text-danger">{errors[k]}</p>;

  return (
    <Modal open onClose={onClose} size="xl" title={product ? t('admin.products.edit') : t('admin.products.new')} description={product ? `${product.sku} · ${l(product.name)}` : undefined}
      footer={<><Button variant="ghost" onClick={onClose}>{t('common.cancel')}</Button><Button type="submit" form="product-form" loading={busy}>{t('common.save')}</Button></>}>
      <form id="product-form" onSubmit={submit} noValidate className="grid gap-6 lg:grid-cols-[1.3fr_1fr]">
        <div className="space-y-5">
          <LocalizedInput label={t('admin.products.name')} value={d.name} onChange={(v) => set('name', v)} error={errors.name} />
          <LocalizedInput label={t('admin.products.description')} value={d.description} onChange={(v) => set('description', v)} multiline error={errors.description} />
          <LocalizedInput label={t('product.origin')} value={d.origin} onChange={(v) => set('origin', v)} />
          <div className="grid gap-4 sm:grid-cols-3">
            <Select label={t('admin.col.category')} value={d.categoryId} onChange={(e) => set('categoryId', e.target.value)} options={db.categories.map((c) => ({ value: c.id, label: l(c.name) }))} />
            <Select label={t('admin.col.brand')} value={d.brandId} onChange={(e) => set('brandId', e.target.value)} options={db.brands.map((b) => ({ value: b.id, label: b.name }))} />
            <Select label={t('admin.nav.suppliers')} value={d.supplierId ?? ''} onChange={(e) => set('supplierId', e.target.value || undefined)} options={[{ value: '', label: '—' }, ...db.suppliers.map((s) => ({ value: s.id, label: s.name }))]} />
          </div>
          <div className="grid gap-4 sm:grid-cols-4">
            <Input label={`${t('admin.col.price')}, TMT`} type="number" step="0.01" min="0" value={d.price} onChange={(e) => set('price', e.target.value)} error={err('price')} required />
            <Input label={t('admin.products.discount')} type="number" min="0" max="90" value={d.discountPercent} onChange={(e) => set('discountPercent', e.target.value)} error={err('discountPercent')} />
            <Input label={t('admin.products.unitSize')} type="number" step="0.1" min="0" value={d.unitSize} onChange={(e) => set('unitSize', e.target.value)} error={err('unitSize')} required />
            <Select label={t('admin.products.unit')} value={d.unit} onChange={(e) => set('unit', e.target.value as Unit)} options={UNITS.map((u) => ({ value: u, label: u }))} />
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <Input label={t('admin.col.stock')} type="number" min="0" value={d.stock} onChange={(e) => set('stock', e.target.value)} error={err('stock')} required />
            <Input label={t('admin.products.threshold')} type="number" min="0" value={d.lowStockThreshold} onChange={(e) => set('lowStockThreshold', e.target.value)} error={err('lowStockThreshold')} />
            <Input label={t('admin.products.shelfLife')} type="number" min="1" value={d.shelfLifeDays} onChange={(e) => set('shelfLifeDays', e.target.value)} error={err('shelfLifeDays')} />
          </div>
          {d.price && !Number.isNaN(Number(d.price)) && <p className="text-[13px] text-muted">{t('admin.products.finalPrice')}: <span className="font-bold text-forest">{finalPrice({ price: Number(d.price), discountPercent: Number(d.discountPercent) || 0 }).toFixed(2)} TMT</span></p>}
        </div>

        <div className="space-y-5">
          <div>
            <p className="mb-2 text-[13px] font-semibold">{t('admin.products.images')}<span className="ml-0.5 text-orange-700">*</span></p>
            <div className="grid grid-cols-3 gap-2">
              {d.images.map((src, i) => (
                <div key={src.slice(0, 80) + i} className={cn('group relative overflow-hidden rounded-xl border-2', i === 0 ? 'border-forest' : 'border-transparent')}>
                  <img src={src} alt="" className="aspect-square w-full object-cover" />
                  {i === 0 && <span className="absolute left-1 top-1 rounded-full bg-forest px-2 text-[10px] font-bold text-cream">{t('admin.products.main')}</span>}
                  <div className="absolute inset-x-1 bottom-1 flex justify-end gap-1 opacity-100 sm:opacity-0 sm:group-hover:opacity-100">
                    {i > 0 && <button type="button" onClick={() => set('images', [src, ...d.images.filter((_, j) => j !== i)])} className="rounded-full bg-white p-1.5 text-forest shadow" aria-label={t('admin.products.makeMain')} title={t('admin.products.makeMain')}><Star className="size-3.5" /></button>}
                    <button type="button" onClick={() => set('images', d.images.filter((_, j) => j !== i))} className="rounded-full bg-white p-1.5 text-danger shadow" aria-label={t('common.remove')}><Trash2 className="size-3.5" /></button>
                  </div>
                </div>
              ))}
              <button type="button" onClick={() => fileRef.current?.click()} className="flex aspect-square flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed border-line text-[11.5px] font-semibold text-muted hover:border-forest hover:text-forest">
                <Upload className="size-5" />{t('admin.products.upload')}
              </button>
            </div>
            <input ref={fileRef} type="file" accept="image/*" multiple hidden onChange={(e) => { onFiles(e.target.files); e.target.value = ''; }} />
            {msg('images')}
            <div className="mt-3 flex gap-2">
              <input value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://… / images/…" aria-label={t('admin.products.imageUrl')} className="h-10 min-w-0 flex-1 rounded-xl border border-line px-3 text-[13px] outline-none focus:border-forest" />
              <Button size="sm" variant="soft" icon={<Link2 className="size-3.5" />} onClick={() => { if (url.trim()) { addImage(url.trim()); setUrl(''); } }}>{t('common.add')}</Button>
            </div>
            <button type="button" onClick={() => setLibrary((x) => !x)} className="mt-3 inline-flex items-center gap-1.5 text-[13px] font-semibold text-forest hover:underline"><ImagePlus className="size-4" />{t('admin.products.library')}</button>
            {library && (
              <div className="mt-2 grid max-h-48 grid-cols-6 gap-1.5 overflow-y-auto rounded-xl bg-sand p-2">
                {libraryImages.map((src) => (
                  <button key={src} type="button" onClick={() => addImage(src)} className={cn('overflow-hidden rounded-lg border-2', d.images.includes(src) ? 'border-forest' : 'border-transparent')}>
                    <img src={src} alt="" loading="lazy" className="aspect-square w-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>
          <div>
            <p className="mb-2 text-[13px] font-semibold">{t('admin.products.tags')}</p>
            <div className="grid grid-cols-2 gap-2">
              {TAGS.map((tag) => <Checkbox key={tag} label={t(`tags.${tag}`)} checked={d.tags.includes(tag)} onChange={() => set('tags', d.tags.includes(tag) ? d.tags.filter((x) => x !== tag) : [...d.tags, tag])} />)}
            </div>
          </div>
          <div>
            <p className="mb-2 text-[13px] font-semibold">{t('admin.products.seasons')}</p>
            <div className="grid grid-cols-2 gap-2">
              {SEASONS.map((s) => <Checkbox key={s} label={t(`seasons.${s}`)} checked={d.seasons.includes(s)} onChange={() => set('seasons', d.seasons.includes(s) ? d.seasons.filter((x) => x !== s) : [...d.seasons, s])} />)}
            </div>
          </div>
          <Select label={t('admin.col.status')} value={d.status} onChange={(e) => set('status', e.target.value as Product['status'])} options={[{ value: 'active', label: t('admin.products.active') }, { value: 'draft', label: t('admin.products.draft') }]} hint={t('admin.products.draftHint')} />
        </div>
      </form>
    </Modal>
  );
}

export default function AdminProducts() {
  const { t, l, money } = useI18n();
  const db = useData();
  const toast = useToast();
  const { categoryById, brandById } = useCatalog();
  useTitle(t('admin.nav.products'));
  const [q, setQ] = useState('');
  const [cat, setCat] = useState('all');
  const [status, setStatus] = useState('all');
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<Product | null | 'new'>(null);
  const [deleting, setDeleting] = useState<Product | null>(null);

  const rows = useMemo(() => {
    const nq = normalize(q);
    return db.products.filter((p) =>
      (cat === 'all' || p.categoryId === cat) &&
      (status === 'all' || (status === 'out' ? p.stock === 0 : status === 'low' ? stockState(p) === 'low' : p.status === status)) &&
      (!nq || p.sku.toLowerCase().includes(nq) || (Object.values(p.name) as string[]).some((n) => normalize(n).includes(nq))));
  }, [db.products, q, cat, status]);
  const paged = usePaged(rows, page);

  const duplicate = async (p: Product) => {
    const { id: _id, slug: _slug, sku: _sku, createdAt: _c, rating: _r, reviewCount: _rc, soldCount: _s, ...rest } = p;
    await catalogService.saveProduct({ ...rest, name: { tk: `${p.name.tk} (göçürme)`, ru: `${p.name.ru} (копия)`, en: `${p.name.en} (copy)` }, status: 'draft' });
    toast.success(t('admin.products.duplicated'));
  };

  return (
    <>
      <AdminPageHeader title={t('admin.nav.products')} text={t('admin.products.text', { count: db.products.length })} actions={<Button icon={<Plus className="size-4" />} onClick={() => setEditing('new')}>{t('admin.products.new')}</Button>} />
      <Card padded={false}>
        <div className="flex flex-wrap gap-2 p-4">
          <SearchInput value={q} onChange={(v) => { setQ(v); setPage(1); }} placeholder={t('admin.products.search')} />
          <FilterSelect label={t('admin.col.category')} value={cat} onChange={(v) => { setCat(v); setPage(1); }} options={[{ value: 'all', label: t('admin.allCategories') }, ...db.categories.map((c) => ({ value: c.id, label: l(c.name) }))]} />
          <FilterSelect label={t('admin.col.status')} value={status} onChange={(v) => { setStatus(v); setPage(1); }} options={[{ value: 'all', label: t('admin.allStatuses') }, { value: 'active', label: t('admin.products.active') }, { value: 'draft', label: t('admin.products.draft') }, { value: 'low', label: t('stock.low') }, { value: 'out', label: t('stock.out') }]} />
        </div>
        <DataTable
          rows={paged.slice}
          rowKey={(p) => p.id}
          columns={[
            { key: 'p', header: t('admin.col.product'), cell: (p) => (
              <div className="flex items-center gap-3">
                <img src={p.images[0]} alt="" className="size-11 rounded-xl object-cover" />
                <div className="min-w-0"><p className="max-w-64 truncate font-semibold">{l(p.name)}</p><p className="text-[12px] text-muted">{p.sku}</p></div>
              </div>) },
            { key: 'c', header: t('admin.col.category'), cell: (p) => l(categoryById.get(p.categoryId)?.name) },
            { key: 'b', header: t('admin.col.brand'), cell: (p) => <span className="text-muted">{brandById.get(p.brandId)?.name}</span> },
            { key: 'pr', header: t('admin.col.price'), align: 'right', cell: (p) => <span>{money(finalPrice(p))}{p.discountPercent ? <span className="ml-1.5 text-[11.5px] font-bold text-orange-700">−{p.discountPercent}%</span> : null}</span> },
            { key: 's', header: t('admin.col.stock'), align: 'right', cell: (p) => <span className={cn('font-semibold tabular-nums', p.stock === 0 ? 'text-danger' : p.stock <= p.lowStockThreshold && 'text-orange-700')}>{p.stock}</span> },
            { key: 'st', header: t('admin.col.status'), cell: (p) => <Badge tone={p.status === 'active' ? 'success' : 'muted'}>{p.status === 'active' ? t('admin.products.active') : t('admin.products.draft')}</Badge> },
            { key: 'a', header: '', align: 'right', cell: (p) => (
              <div className="flex justify-end gap-1">
                <button type="button" onClick={() => setEditing(p)} className="rounded-full p-2 hover:bg-sand" aria-label={t('common.edit')} title={t('common.edit')}><Pencil className="size-4" /></button>
                <button type="button" onClick={() => duplicate(p)} className="rounded-full p-2 hover:bg-sand" aria-label={t('admin.products.duplicate')} title={t('admin.products.duplicate')}><Copy className="size-4" /></button>
                <button type="button" onClick={() => setDeleting(p)} className="rounded-full p-2 text-danger hover:bg-sand" aria-label={t('common.delete')} title={t('common.delete')}><Trash2 className="size-4" /></button>
              </div>) },
          ]}
        />
        <Pager page={paged.page} pages={paged.pages} onChange={setPage} />
      </Card>
      {editing && <ProductForm product={editing === 'new' ? null : editing} onClose={() => setEditing(null)} />}
      <ConfirmDialog open={!!deleting} onClose={() => setDeleting(null)} title={t('admin.products.deleteTitle')} message={t('admin.products.deleteText', { name: l(deleting?.name) })} confirmLabel={t('common.delete')}
        onConfirm={async () => { await catalogService.deleteProduct(deleting!.id); setDeleting(null); toast.info(t('admin.products.deleted')); }} />
    </>
  );
}
