import type { AppNotification, Database, Product } from '@/types';
import { uid } from '@/utils/misc';

export function pushNotification(db: Database, n: Omit<AppNotification, 'id' | 'createdAt' | 'read'>): void {
  db.notifications.unshift({ ...n, id: uid('n'), createdAt: new Date().toISOString(), read: false });
  if (db.notifications.length > 300) db.notifications.length = 300;
}

/** Raises a back-office alert when a product crosses its low-stock threshold. */
export function pushLowStockAlert(db: Database, product: Product, previousStock: number): void {
  const crossedLow = previousStock > product.lowStockThreshold && product.stock <= product.lowStockThreshold && product.stock > 0;
  const soldOut = previousStock > 0 && product.stock === 0;
  if (!crossedLow && !soldOut) return;
  pushNotification(db, {
    audience: 'admin',
    type: 'stock',
    key: soldOut ? 'notifications.outOfStock' : 'notifications.lowStock',
    params: { productId: product.id, stock: product.stock },
    link: '/admin/inventory',
  });
}
