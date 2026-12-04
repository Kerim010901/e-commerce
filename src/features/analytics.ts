import type { Category, Order, Product, User } from '@/types';
import { addDays, round2, startOfDay, toISODate } from '@/utils/format';

const counted = (o: Order) => o.status !== 'cancelled';

export function ordersInRange(orders: Order[], from: Date, to: Date): Order[] {
  const a = from.getTime();
  const b = to.getTime();
  return orders.filter((o) => {
    const t = new Date(o.createdAt).getTime();
    return t >= a && t <= b;
  });
}

export function revenueSeries(orders: Order[], days: number, now = new Date()) {
  const start = startOfDay(addDays(now, -(days - 1)));
  const buckets = new Map<string, { revenue: number; orders: number }>();
  for (let i = 0; i < days; i++) buckets.set(toISODate(addDays(start, i)), { revenue: 0, orders: 0 });
  for (const o of orders) {
    if (!counted(o)) continue;
    const key = toISODate(new Date(o.createdAt));
    const b = buckets.get(key);
    if (b) {
      b.revenue += o.total;
      b.orders += 1;
    }
  }
  return [...buckets.entries()].map(([date, v]) => ({ date, revenue: round2(v.revenue), orders: v.orders }));
}

export function periodKpis(orders: Order[], users: User[], days: number, now = new Date()) {
  const end = now;
  const start = startOfDay(addDays(now, -(days - 1)));
  const prevStart = addDays(start, -days);
  const current = ordersInRange(orders, start, end).filter(counted);
  const previous = ordersInRange(orders, prevStart, new Date(start.getTime() - 1)).filter(counted);
  const revenue = round2(current.reduce((s, o) => s + o.total, 0));
  const prevRevenue = previous.reduce((s, o) => s + o.total, 0);
  const pct = (a: number, b: number) => (b === 0 ? (a > 0 ? 100 : 0) : Math.round(((a - b) / b) * 100));
  const customers = users.filter((u) => u.role === 'customer');
  const newCustomers = customers.filter((u) => new Date(u.createdAt) >= start).length;
  return {
    revenue,
    revenueChange: pct(revenue, prevRevenue),
    orders: current.length,
    ordersChange: pct(current.length, previous.length),
    avgOrder: current.length ? round2(revenue / current.length) : 0,
    customers: customers.length,
    newCustomers,
  };
}

export function salesByCategory(orders: Order[], products: Product[], categories: Category[], from: Date) {
  const catOf = new Map(products.map((p) => [p.id, p.categoryId]));
  const totals = new Map<string, number>();
  for (const o of orders) {
    if (!counted(o) || new Date(o.createdAt) < from) continue;
    for (const i of o.items) {
      const c = catOf.get(i.productId);
      if (c) totals.set(c, (totals.get(c) ?? 0) + i.unitPrice * i.quantity);
    }
  }
  return categories
    .map((c) => ({ category: c, revenue: round2(totals.get(c.id) ?? 0) }))
    .filter((x) => x.revenue > 0)
    .sort((a, b) => b.revenue - a.revenue);
}

export function topProducts(orders: Order[], from: Date, limit = 5) {
  const agg = new Map<string, { qty: number; revenue: number }>();
  for (const o of orders) {
    if (!counted(o) || new Date(o.createdAt) < from) continue;
    for (const i of o.items) {
      const cur = agg.get(i.productId) ?? { qty: 0, revenue: 0 };
      cur.qty += i.quantity;
      cur.revenue += i.unitPrice * i.quantity;
      agg.set(i.productId, cur);
    }
  }
  return [...agg.entries()]
    .map(([productId, v]) => ({ productId, qty: v.qty, revenue: round2(v.revenue) }))
    .sort((a, b) => b.revenue - a.revenue)
    .slice(0, limit);
}

export function statusBreakdown(orders: Order[]) {
  const map = new Map<Order['status'], number>();
  for (const o of orders) map.set(o.status, (map.get(o.status) ?? 0) + 1);
  return map;
}

/** Aggregates revenue per calendar month for the reports page. */
export function revenueByMonth(orders: Order[], months: number, now = new Date()) {
  const out: { year: number; month: number; revenue: number; orders: number }[] = [];
  for (let i = months - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    out.push({ year: d.getFullYear(), month: d.getMonth(), revenue: 0, orders: 0 });
  }
  for (const o of orders) {
    if (!counted(o)) continue;
    const d = new Date(o.createdAt);
    const b = out.find((x) => x.year === d.getFullYear() && x.month === d.getMonth());
    if (b) {
      b.revenue = round2(b.revenue + o.total);
      b.orders += 1;
    }
  }
  return out;
}
