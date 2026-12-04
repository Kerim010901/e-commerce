import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, ArrowRight, Banknote, ClipboardList, ShoppingCart, Users } from 'lucide-react';
import { useI18n } from '@/i18n';
import { useData } from '@/context/DataContext';
import { useCatalog } from '@/hooks/useCatalog';
import { useTitle } from '@/hooks';
import { periodKpis, revenueSeries, salesByCategory, statusBreakdown, topProducts } from '@/features/analytics';
import { addDays, startOfDay } from '@/utils/format';
import { AdminPageHeader, Card, DataTable, StatCard } from '@/components/admin/AdminUI';
import { AreaChart, RankBars } from '@/components/admin/Charts';
import { Segmented } from '@/components/ui/Display';
import { StatusBadge } from '@/components/order/OrderParts';
import { ORDER_FLOW } from '@/services/order.service';

export default function AdminDashboard() {
  const { t, l, money, num, date } = useI18n();
  const db = useData();
  const { productById, categories } = useCatalog();
  useTitle(t('admin.nav.dashboard'));
  const [days, setDays] = useState<'7' | '30' | '90'>('30');
  const n = Number(days);
  const now = new Date();
  const from = startOfDay(addDays(now, -(n - 1)));

  const kpi = useMemo(() => periodKpis(db.orders, db.users, n), [db.orders, db.users, n]);
  const series = useMemo(() => revenueSeries(db.orders, n), [db.orders, n]);
  const byCat = useMemo(() => salesByCategory(db.orders, db.products, categories, from), [db.orders, db.products, categories, from.getTime()]); // eslint-disable-line react-hooks/exhaustive-deps
  const top = useMemo(() => topProducts(db.orders, from, 6), [db.orders, from.getTime()]); // eslint-disable-line react-hooks/exhaustive-deps
  const statuses = statusBreakdown(db.orders.filter((o) => new Date(o.createdAt) >= from));
  const recent = [...db.orders].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 7);
  const lowStock = db.products.filter((p) => p.status === 'active' && p.stock <= p.lowStockThreshold).sort((a, b) => a.stock - b.stock);

  return (
    <>
      <AdminPageHeader
        title={t('admin.nav.dashboard')}
        text={t('admin.dashboard.text')}
        actions={<Segmented size="sm" value={days} onChange={setDays} options={[{ value: '7', label: t('admin.range.7') }, { value: '30', label: t('admin.range.30') }, { value: '90', label: t('admin.range.90') }]} />}
      />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label={t('admin.kpi.revenue')} value={money(kpi.revenue)} change={kpi.revenueChange} icon={<Banknote className="size-4" />} />
        <StatCard label={t('admin.kpi.orders')} value={num(kpi.orders)} change={kpi.ordersChange} icon={<ClipboardList className="size-4" />} />
        <StatCard label={t('admin.kpi.avgOrder')} value={money(kpi.avgOrder)} icon={<ShoppingCart className="size-4" />} hint={t('admin.kpi.perOrder')} />
        <StatCard label={t('admin.kpi.customers')} value={num(kpi.customers)} icon={<Users className="size-4" />} hint={t('admin.kpi.newCustomers', { count: kpi.newCustomers })} />
      </div>

      <div className="mt-5 grid gap-5 xl:grid-cols-[1.7fr_1fr]">
        <Card title={t('admin.dashboard.revenueChart')} action={<span className="text-[12.5px] text-muted">{t('admin.dashboard.daily')}</span>}>
          <AreaChart ariaLabel={t('admin.dashboard.revenueChart')} format={money} data={series.map((s) => ({ label: date(s.date, 'dayMonth'), tooltipLabel: `${date(s.date, 'weekdayDay')} · ${t('admin.ordersCount', { count: s.orders })}`, value: s.revenue }))} />
        </Card>
        <Card title={t('admin.dashboard.byCategory')}>
          {byCat.length ? <RankBars format={money} rows={byCat.slice(0, 7).map((c) => ({ label: l(c.category.name), value: c.revenue }))} /> : <p className="text-muted">{t('admin.noResults')}</p>}
        </Card>
      </div>

      <div className="mt-5 grid gap-5 xl:grid-cols-[1.7fr_1fr]">
        <Card title={t('admin.dashboard.recentOrders')} action={<Link to="/admin/orders" className="inline-flex items-center gap-1 text-[13px] font-semibold text-forest hover:underline">{t('common.viewAll')} <ArrowRight className="size-3.5" /></Link>} padded={false}>
          <DataTable
            rows={recent}
            rowKey={(o) => o.id}
            columns={[
              { key: 'n', header: t('admin.col.order'), cell: (o) => <Link to={`/admin/orders?open=${o.id}`} className="font-bold text-forest hover:underline">{o.number}</Link> },
              { key: 'c', header: t('admin.col.customer'), cell: (o) => o.customer.name },
              { key: 'd', header: t('admin.col.date'), cell: (o) => <span className="text-muted">{date(o.createdAt, 'dateTime')}</span> },
              { key: 's', header: t('admin.col.status'), cell: (o) => <StatusBadge status={o.status} /> },
              { key: 't', header: t('admin.col.total'), align: 'right', cell: (o) => <span className="font-semibold">{money(o.total)}</span> },
            ]}
          />
        </Card>
        <div className="space-y-5">
          <Card title={t('admin.dashboard.statuses')}>
            <ul className="grid grid-cols-2 gap-2">
              {[...ORDER_FLOW, 'cancelled' as const].map((s) => (
                <li key={s} className="flex items-center justify-between rounded-xl bg-cream px-3 py-2.5 text-[13px]">
                  <StatusBadge status={s} />
                  <span className="font-bold tabular-nums">{statuses.get(s) ?? 0}</span>
                </li>
              ))}
            </ul>
          </Card>
          <Card title={<span className="flex items-center gap-2"><AlertTriangle className="size-4 text-orange-700" />{t('admin.dashboard.lowStock', { count: lowStock.length })}</span>} action={<Link to="/admin/inventory" className="text-[13px] font-semibold text-forest hover:underline">{t('admin.nav.inventory')}</Link>}>
            <ul className="space-y-2.5">
              {lowStock.slice(0, 6).map((p) => (
                <li key={p.id} className="flex items-center gap-3">
                  <img src={p.images[0]} alt="" className="size-9 rounded-lg object-cover" />
                  <span className="min-w-0 flex-1 truncate text-[13.5px] font-semibold">{l(p.name)}</span>
                  <span className={p.stock === 0 ? 'text-[12.5px] font-bold text-danger' : 'text-[12.5px] font-bold text-orange-700'}>{p.stock === 0 ? t('stock.out') : t('admin.left', { count: p.stock })}</span>
                </li>
              ))}
              {lowStock.length === 0 && <li className="text-[13px] text-muted">{t('admin.dashboard.stockOk')}</li>}
            </ul>
          </Card>
        </div>
      </div>

      <Card className="mt-5" title={t('admin.dashboard.bestSellers')}>
        <RankBars format={money} rows={top.map((x) => ({ label: l(productById.get(x.productId)?.name), value: x.revenue, sub: `· ${num(x.qty)} ×` }))} />
      </Card>
    </>
  );
}
