import type { CartLine, Order, OrderAddress, OrderStatus, PaymentMethod, PaymentStatus, SubstitutionPreference } from '@/types';
import { ApiError, request } from './http';
import { mockDb } from './mockDb';
import { pushLowStockAlert, pushNotification } from './notify';
import { checkCoupon, computeTotals, priceLines } from '@/features/pricing';
import { deliveryDays } from '@/features/delivery';
import { uid } from '@/utils/misc';
import { normalizePhone } from '@/utils/validation';

export interface PlaceOrderInput {
  userId?: string;
  customer: { name: string; phone: string; email?: string };
  lines: CartLine[];
  couponCode?: string;
  points: number;
  address: OrderAddress;
  delivery: { date: string; slotId: string };
  payment: { method: PaymentMethod; cardBrand?: string; cardLast4?: string };
  substitution: SubstitutionPreference;
  notes?: string;
}

export const ORDER_FLOW: OrderStatus[] = ['pending', 'confirmed', 'packed', 'shipped', 'delivered'];

export function nextStatuses(status: OrderStatus): OrderStatus[] {
  if (status === 'delivered' || status === 'cancelled') return [];
  const i = ORDER_FLOW.indexOf(status);
  const forward = ORDER_FLOW.slice(i + 1, i + 2);
  return status === 'shipped' ? forward : [...forward, 'cancelled'];
}

export const orderService = {
  /**
   * Creates an order. Prices, stock, coupon and slot capacity are re-validated here
   * (the backend does the same) — the client-side totals are never trusted.
   */
  placeOrder(input: PlaceOrderInput): Promise<Order> {
    return request('POST', '/orders', input, () =>
      mockDb.update((db) => {
        const lines = priceLines(input.lines, db.products);
        if (!lines.length) throw new ApiError(400, 'errors.emptyCart');
        const missing = lines.find((l) => !l.available);
        if (missing) throw new ApiError(409, 'errors.outOfStock');

        const zone = db.settings.zones.find((z) => z.id === input.address.zoneId && z.active);
        if (!zone) throw new ApiError(400, 'errors.zone');
        const day = deliveryDays(db.settings, zone, db.orders).find((d) => d.date === input.delivery.date);
        const slot = day?.slots.find((s) => s.slot.id === input.delivery.slotId);
        if (!slot?.available) throw new ApiError(409, 'errors.slotFull');

        const subtotal = lines.reduce((s, l) => s + l.lineTotal, 0);
        let coupon = null;
        if (input.couponCode) {
          const check = checkCoupon(input.couponCode, db.coupons, subtotal);
          if (!check.ok) throw new ApiError(400, check.error.key);
          coupon = check.coupon;
        }
        const user = input.userId ? db.users.find((u) => u.id === input.userId) : undefined;
        const points = user ? Math.min(input.points, user.loyaltyPoints) : 0;
        const totals = computeTotals({ lines, coupon, zone, points, settings: db.settings });

        db.counters.order += 1;
        const now = new Date().toISOString();
        const number = `FR-${db.counters.order}`;
        const paymentStatus: PaymentStatus = input.payment.method === 'online_card' ? 'awaiting' : 'unpaid';
        const order: Order = {
          id: uid('o'),
          number,
          userId: user?.id,
          customer: input.customer,
          items: lines.map((l) => ({
            productId: l.product.id,
            name: l.product.name,
            image: l.product.images[0],
            unit: l.product.unit,
            unitSize: l.product.unitSize,
            unitPrice: l.unitPrice,
            originalPrice: l.product.price,
            quantity: l.quantity,
          })),
          subtotal: totals.subtotal,
          savings: totals.savings,
          couponCode: coupon?.code,
          couponDiscount: totals.couponDiscount,
          pointsRedeemed: totals.pointsUsed,
          pointsDiscount: totals.pointsDiscount,
          deliveryFee: totals.deliveryFee,
          total: totals.total,
          address: input.address,
          delivery: input.delivery,
          payment: {
            method: input.payment.method,
            status: paymentStatus,
            cardBrand: input.payment.cardBrand,
            cardLast4: input.payment.cardLast4,
            reference: input.payment.method === 'online_card' ? `PAY-${Date.now().toString(36).toUpperCase()}` : undefined,
          },
          substitution: input.substitution,
          notes: input.notes,
          status: 'pending',
          history: [{ status: 'pending', at: now }],
          pointsEarned: Math.floor(totals.total * db.settings.loyalty.pointsPerTmt),
          createdAt: now,
        };

        for (const l of lines) {
          const p = db.products.find((x) => x.id === l.product.id)!;
          const prev = p.stock;
          p.stock -= l.quantity;
          p.soldCount += l.quantity;
          db.inventoryLog.unshift({ id: uid('inv'), productId: p.id, delta: -l.quantity, reason: 'sale', note: number, at: now });
          pushLowStockAlert(db, p, prev);
        }
        if (coupon) db.coupons.find((c) => c.id === coupon.id)!.usedCount += 1;
        if (user && totals.pointsUsed > 0) {
          user.loyaltyPoints -= totals.pointsUsed;
          db.pointsLedger.unshift({ id: uid('pl'), userId: user.id, delta: -totals.pointsUsed, reason: 'redeem', orderNumber: number, at: now });
        }
        if (user) {
          pushNotification(db, { audience: user.id, type: 'order', key: 'notifications.orderPlaced', params: { number }, link: `/account/orders/${order.id}` });
        }
        pushNotification(db, { audience: 'admin', type: 'order', key: 'notifications.newOrder', params: { number, total: order.total }, link: `/admin/orders?open=${order.id}` });
        db.orders.push(order);
        return order;
      }),
    );
  },

  /** Public tracking: order number + phone used at checkout. */
  trackOrder(number: string, phone: string): Promise<Order | null> {
    return request('GET', `/orders/track?number=${encodeURIComponent(number)}&phone=${encodeURIComponent(phone)}`, undefined, () => {
      const n = number.trim().toUpperCase().replace(/^(FR)?-?/, 'FR-');
      const p = normalizePhone(phone);
      const order = mockDb.get().orders.find((o) => o.number === n);
      if (!order || !p || normalizePhone(order.customer.phone) !== p) return null;
      return order;
    });
  },

  updateStatus(orderId: string, status: OrderStatus): Promise<Order> {
    return request('PATCH', `/orders/${orderId}/status`, { status }, () =>
      mockDb.update((db) => {
        const order = db.orders.find((o) => o.id === orderId);
        if (!order) throw new ApiError(404, 'errors.notFound');
        if (!nextStatuses(order.status).includes(status)) throw new ApiError(409, 'errors.statusTransition');
        const now = new Date().toISOString();
        order.status = status;
        order.history.push({ status, at: now });
        const user = order.userId ? db.users.find((u) => u.id === order.userId) : undefined;

        if (status === 'delivered') {
          if (order.payment.method !== 'online_card') order.payment.status = 'paid';
          if (user && order.pointsEarned > 0) {
            user.loyaltyPoints += order.pointsEarned;
            db.pointsLedger.unshift({ id: uid('pl'), userId: user.id, delta: order.pointsEarned, reason: 'order', orderNumber: order.number, at: now });
          }
        }
        if (status === 'cancelled') {
          for (const item of order.items) {
            const p = db.products.find((x) => x.id === item.productId);
            if (!p) continue;
            p.stock += item.quantity;
            p.soldCount = Math.max(0, p.soldCount - item.quantity);
            db.inventoryLog.unshift({ id: uid('inv'), productId: p.id, delta: item.quantity, reason: 'return', note: order.number, at: now });
          }
          if (order.payment.status === 'paid') order.payment.status = 'refunded';
          if (user && order.pointsRedeemed > 0) {
            user.loyaltyPoints += order.pointsRedeemed;
            db.pointsLedger.unshift({ id: uid('pl'), userId: user.id, delta: order.pointsRedeemed, reason: 'refund', orderNumber: order.number, at: now });
          }
        }
        if (user) {
          pushNotification(db, { audience: user.id, type: 'order', key: 'notifications.orderStatus', params: { number: order.number, status }, link: `/account/orders/${order.id}` });
        }
        return order;
      }),
    );
  },

  cancelByCustomer(orderId: string, userId: string): Promise<Order> {
    const order = mockDb.get().orders.find((o) => o.id === orderId);
    if (!order || order.userId !== userId) return Promise.reject(new ApiError(404, 'errors.notFound'));
    if (!['pending', 'confirmed'].includes(order.status)) return Promise.reject(new ApiError(409, 'errors.cannotCancel'));
    return orderService.updateStatus(orderId, 'cancelled');
  },

  assignCourier(orderId: string, courierId: string | undefined): Promise<void> {
    return request('PATCH', `/orders/${orderId}/courier`, { courierId }, () =>
      mockDb.update((db) => {
        const order = db.orders.find((o) => o.id === orderId);
        if (!order) throw new ApiError(404, 'errors.notFound');
        order.delivery.courierId = courierId || undefined;
      }),
    );
  },

  updatePaymentStatus(orderId: string, status: PaymentStatus): Promise<void> {
    return request('PATCH', `/orders/${orderId}/payment`, { status }, () =>
      mockDb.update((db) => {
        const order = db.orders.find((o) => o.id === orderId);
        if (!order) throw new ApiError(404, 'errors.notFound');
        order.payment.status = status;
        if (order.userId) {
          pushNotification(db, { audience: order.userId, type: 'order', key: 'notifications.paymentStatus', params: { number: order.number, status }, link: `/account/orders/${order.id}` });
        }
      }),
    );
  },
};
