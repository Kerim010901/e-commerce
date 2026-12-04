import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { CartLine, Coupon } from '@/types';
import { useData } from './DataContext';
import { checkCoupon, computeTotals, priceLines, type PricedLine, type Totals } from '@/features/pricing';
import { readStorage, writeStorage } from '@/utils/misc';
import type { FieldError } from '@/utils/validation';

interface CartValue {
  lines: CartLine[];
  priced: PricedLine[];
  totals: Totals;
  count: number;
  coupon: Coupon | null;
  couponCode: string;
  couponError: FieldError | null;
  quantityOf: (productId: string) => number;
  add: (productId: string, quantity?: number) => number;
  setQuantity: (productId: string, quantity: number) => void;
  remove: (productId: string) => void;
  clear: () => void;
  applyCoupon: (code: string) => FieldError | null;
  removeCoupon: () => void;
  drawerOpen: boolean;
  openDrawer: () => void;
  closeDrawer: () => void;
}

const CartContext = createContext<CartValue | null>(null);
const CART_KEY = 'fresora.cart';
const COUPON_KEY = 'fresora.coupon';

export function CartProvider({ children }: { children: ReactNode }) {
  const db = useData();
  const [lines, setLines] = useState<CartLine[]>(() => readStorage<CartLine[]>(CART_KEY, []));
  const [couponCode, setCouponCode] = useState<string>(() => readStorage<string>(COUPON_KEY, ''));
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    writeStorage(CART_KEY, lines);
  }, [lines]);
  useEffect(() => {
    writeStorage(COUPON_KEY, couponCode);
  }, [couponCode]);

  const stockOf = useCallback((id: string) => db.products.find((p) => p.id === id)?.stock ?? 0, [db.products]);

  const add = useCallback(
    (productId: string, quantity = 1) => {
      const stock = stockOf(productId);
      const current = lines.find((l) => l.productId === productId)?.quantity ?? 0;
      const next = Math.min(stock, current + quantity);
      const added = next - current;
      if (added <= 0) return 0;
      setLines((prev) =>
        prev.some((l) => l.productId === productId)
          ? prev.map((l) => (l.productId === productId ? { ...l, quantity: next } : l))
          : [...prev, { productId, quantity: next }],
      );
      return added;
    },
    [stockOf, lines],
  );

  const setQuantity = useCallback(
    (productId: string, quantity: number) => {
      const q = Math.min(Math.max(0, Math.floor(quantity)), stockOf(productId));
      setLines((prev) => (q <= 0 ? prev.filter((l) => l.productId !== productId) : prev.map((l) => (l.productId === productId ? { ...l, quantity: q } : l))));
    },
    [stockOf],
  );

  const remove = useCallback((productId: string) => setLines((prev) => prev.filter((l) => l.productId !== productId)), []);
  const clear = useCallback(() => {
    setLines([]);
    setCouponCode('');
  }, []);

  const priced = useMemo(() => priceLines(lines, db.products), [lines, db.products]);
  const subtotal = priced.reduce((s, l) => s + l.lineTotal, 0);

  const couponCheck = useMemo(() => (couponCode ? checkCoupon(couponCode, db.coupons, subtotal) : null), [couponCode, db.coupons, subtotal]);
  const coupon = couponCheck?.ok ? couponCheck.coupon : null;
  const couponError = couponCheck && !couponCheck.ok ? couponCheck.error : null;

  const totals = useMemo(() => computeTotals({ lines: priced, coupon, settings: db.settings }), [priced, coupon, db.settings]);

  const applyCoupon = useCallback(
    (code: string) => {
      const check = checkCoupon(code, db.coupons, subtotal);
      if (check.ok) {
        setCouponCode(check.coupon.code);
        return null;
      }
      return check.error;
    },
    [db.coupons, subtotal],
  );

  const value: CartValue = {
    lines,
    priced,
    totals,
    count: priced.reduce((s, l) => s + l.quantity, 0),
    coupon,
    couponCode,
    couponError,
    quantityOf: (id) => lines.find((l) => l.productId === id)?.quantity ?? 0,
    add,
    setQuantity,
    remove,
    clear,
    applyCoupon,
    removeCoupon: () => setCouponCode(''),
    drawerOpen,
    openDrawer: () => setDrawerOpen(true),
    closeDrawer: () => setDrawerOpen(false),
  };
  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartValue {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used inside CartProvider');
  return ctx;
}
