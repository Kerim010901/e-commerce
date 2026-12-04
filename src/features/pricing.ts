import type { CartLine, Coupon, DeliveryZone, Product, StoreSettings } from '@/types';
import type { FieldError } from '@/utils/validation';
import { finalPrice } from './catalog';
import { round2, toISODate } from '@/utils/format';

export interface PricedLine {
  product: Product;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
  lineSavings: number;
  /** False when the requested quantity is no longer in stock. */
  available: boolean;
}

export function priceLines(lines: CartLine[], products: Product[]): PricedLine[] {
  const byId = new Map(products.map((p) => [p.id, p]));
  return lines.flatMap((line) => {
    const product = byId.get(line.productId);
    if (!product || product.status !== 'active') return [];
    const unitPrice = finalPrice(product);
    return [{
      product,
      quantity: line.quantity,
      unitPrice,
      lineTotal: round2(unitPrice * line.quantity),
      lineSavings: round2((product.price - unitPrice) * line.quantity),
      available: product.stock >= line.quantity,
    }];
  });
}

export type CouponCheck = { ok: true; coupon: Coupon } | { ok: false; error: FieldError };

export function checkCoupon(code: string, coupons: Coupon[], subtotal: number, now = new Date()): CouponCheck {
  const coupon = coupons.find((c) => c.code.toUpperCase() === code.trim().toUpperCase());
  if (!coupon || !coupon.active) return { ok: false, error: { key: 'coupon.invalid' } };
  if (coupon.expiresAt && coupon.expiresAt < toISODate(now)) return { ok: false, error: { key: 'coupon.expired' } };
  if (coupon.usageLimit !== undefined && coupon.usedCount >= coupon.usageLimit) return { ok: false, error: { key: 'coupon.limit' } };
  if (subtotal < coupon.minOrder) return { ok: false, error: { key: 'coupon.minOrder', params: { amount: coupon.minOrder } } };
  return { ok: true, coupon };
}

export interface Totals {
  itemCount: number;
  subtotal: number;
  savings: number;
  couponDiscount: number;
  freeDelivery: boolean;
  deliveryFee: number;
  freeDeliveryRemaining: number;
  pointsUsed: number;
  pointsDiscount: number;
  maxPoints: number;
  total: number;
}

export function computeTotals(params: {
  lines: PricedLine[];
  coupon?: Coupon | null;
  zone?: DeliveryZone;
  points?: number;
  settings: StoreSettings;
}): Totals {
  const { lines, coupon, settings } = params;
  const zone = params.zone ?? settings.zones[0];
  const subtotal = round2(lines.reduce((s, l) => s + l.lineTotal, 0));
  const savings = round2(lines.reduce((s, l) => s + l.lineSavings, 0));
  const itemCount = lines.reduce((s, l) => s + l.quantity, 0);

  let couponDiscount = 0;
  if (coupon?.type === 'percent') couponDiscount = round2((subtotal * coupon.value) / 100);
  if (coupon?.type === 'fixed') couponDiscount = Math.min(coupon.value, subtotal);

  const freeDelivery = subtotal === 0 || subtotal >= zone.freeFrom || coupon?.type === 'free_delivery';
  const deliveryFee = freeDelivery ? 0 : zone.fee;
  const freeDeliveryRemaining = Math.max(0, round2(zone.freeFrom - subtotal));

  const { pointValue, maxRedeemPercent } = settings.loyalty;
  const redeemCap = round2(((subtotal - couponDiscount) * maxRedeemPercent) / 100);
  const maxPoints = Math.max(0, Math.floor(redeemCap / pointValue));
  const pointsUsed = Math.min(Math.max(0, Math.floor(params.points ?? 0)), maxPoints);
  const pointsDiscount = round2(pointsUsed * pointValue);

  const total = round2(Math.max(0, subtotal - couponDiscount - pointsDiscount) + deliveryFee);
  return { itemCount, subtotal, savings, couponDiscount, freeDelivery, deliveryFee, freeDeliveryRemaining, pointsUsed, pointsDiscount, maxPoints, total };
}
