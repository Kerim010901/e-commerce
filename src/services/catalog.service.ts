import type { Brand, Category, InventoryMovement, Product, Review } from '@/types';
import { ApiError, request } from './http';
import { mockDb } from './mockDb';
import { slugify, uid } from '@/utils/misc';
import { round2 } from '@/utils/format';
import { pushLowStockAlert } from './notify';

export type ProductInput = Omit<Product, 'id' | 'createdAt' | 'rating' | 'reviewCount' | 'soldCount' | 'slug' | 'sku'> & {
  id?: string;
  slug?: string;
  sku?: string;
};

function uniqueSlug(base: string, products: Product[], selfId?: string): string {
  const root = slugify(base) || 'product';
  let slug = root;
  let i = 2;
  while (products.some((p) => p.slug === slug && p.id !== selfId)) slug = `${root}-${i++}`;
  return slug;
}

export const catalogService = {
  saveProduct(input: ProductInput): Promise<Product> {
    return request(input.id ? 'PUT' : 'POST', input.id ? `/products/${input.id}` : '/products', input, () =>
      mockDb.update((db) => {
        if (input.id) {
          const idx = db.products.findIndex((p) => p.id === input.id);
          if (idx < 0) throw new ApiError(404, 'errors.notFound');
          const prev = db.products[idx];
          const next: Product = { ...prev, ...input, id: prev.id, slug: uniqueSlug(input.slug || input.name.en, db.products, prev.id), sku: input.sku || prev.sku };
          if (next.stock !== prev.stock) {
            db.inventoryLog.unshift({ id: uid('inv'), productId: prev.id, delta: next.stock - prev.stock, reason: 'adjustment', note: 'Product form', at: new Date().toISOString() });
            pushLowStockAlert(db, next, prev.stock);
          }
          db.products[idx] = next;
          return next;
        }
        const maxSku = db.products.reduce((m, p) => Math.max(m, Number(p.sku.replace(/\D/g, '')) || 0), 1000);
        const product: Product = {
          ...input,
          id: uid('p'),
          slug: uniqueSlug(input.slug || input.name.en, db.products),
          sku: input.sku || `FR-${maxSku + 1}`,
          rating: 0,
          reviewCount: 0,
          soldCount: 0,
          createdAt: new Date().toISOString(),
        };
        db.products.unshift(product);
        if (product.stock > 0) {
          db.inventoryLog.unshift({ id: uid('inv'), productId: product.id, delta: product.stock, reason: 'restock', note: 'Initial stock', at: product.createdAt });
        }
        return product;
      }),
    );
  },

  deleteProduct(id: string): Promise<void> {
    return request('DELETE', `/products/${id}`, undefined, () =>
      mockDb.update((db) => {
        db.products = db.products.filter((p) => p.id !== id);
        db.shoppingLists.forEach((l) => (l.items = l.items.filter((i) => i.productId !== id)));
      }),
    );
  },

  adjustStock(productId: string, delta: number, reason: InventoryMovement['reason'], note: string | undefined, by?: string): Promise<void> {
    return request('POST', `/inventory/${productId}/movements`, { delta, reason, note }, () =>
      mockDb.update((db) => {
        const p = db.products.find((x) => x.id === productId);
        if (!p) throw new ApiError(404, 'errors.notFound');
        const prev = p.stock;
        p.stock = Math.max(0, p.stock + delta);
        db.inventoryLog.unshift({ id: uid('inv'), productId, delta: p.stock - prev, reason, note, at: new Date().toISOString(), by });
        pushLowStockAlert(db, p, prev);
      }),
    );
  },

  saveCategory(input: Omit<Category, 'id' | 'slug'> & { id?: string }): Promise<Category> {
    return request(input.id ? 'PUT' : 'POST', input.id ? `/categories/${input.id}` : '/categories', input, () =>
      mockDb.update((db) => {
        const slug = slugify(input.name.en);
        if (input.id) {
          const c = db.categories.find((x) => x.id === input.id);
          if (!c) throw new ApiError(404, 'errors.notFound');
          Object.assign(c, input, { slug: c.slug });
          return c;
        }
        const cat: Category = { ...input, id: uid('cat'), slug: db.categories.some((c) => c.slug === slug) ? `${slug}-${db.categories.length}` : slug };
        db.categories.push(cat);
        return cat;
      }),
    );
  },

  deleteCategory(id: string): Promise<void> {
    return request('DELETE', `/categories/${id}`, undefined, () =>
      mockDb.update((db) => {
        if (db.products.some((p) => p.categoryId === id)) throw new ApiError(409, 'errors.categoryInUse');
        db.categories = db.categories.filter((c) => c.id !== id);
      }),
    );
  },

  saveBrand(input: Omit<Brand, 'id' | 'slug'> & { id?: string }): Promise<Brand> {
    return request(input.id ? 'PUT' : 'POST', input.id ? `/brands/${input.id}` : '/brands', input, () =>
      mockDb.update((db) => {
        if (input.id) {
          const b = db.brands.find((x) => x.id === input.id);
          if (!b) throw new ApiError(404, 'errors.notFound');
          Object.assign(b, input, { slug: slugify(input.name) });
          return b;
        }
        const brand: Brand = { ...input, id: uid('br'), slug: slugify(input.name) };
        db.brands.push(brand);
        return brand;
      }),
    );
  },

  deleteBrand(id: string): Promise<void> {
    return request('DELETE', `/brands/${id}`, undefined, () =>
      mockDb.update((db) => {
        if (db.products.some((p) => p.brandId === id)) throw new ApiError(409, 'errors.brandInUse');
        db.brands = db.brands.filter((b) => b.id !== id);
      }),
    );
  },

  submitReview(input: Pick<Review, 'productId' | 'author' | 'rating' | 'comment' | 'userId'>): Promise<Review> {
    return request('POST', `/products/${input.productId}/reviews`, input, () =>
      mockDb.update((db) => {
        const review: Review = { ...input, id: uid('rv'), createdAt: new Date().toISOString(), status: 'pending' };
        db.reviews.unshift(review);
        db.notifications.unshift({ id: uid('n'), audience: 'admin', type: 'system', key: 'notifications.newReview', params: { productId: input.productId }, link: '/admin/reviews', createdAt: review.createdAt, read: false });
        return review;
      }),
    );
  },

  moderateReview(id: string, status: Review['status']): Promise<void> {
    return request('PATCH', `/reviews/${id}`, { status }, () =>
      mockDb.update((db) => {
        const r = db.reviews.find((x) => x.id === id);
        if (!r) throw new ApiError(404, 'errors.notFound');
        const p = db.products.find((x) => x.id === r.productId);
        if (p && r.status !== 'published' && status === 'published') {
          p.rating = round2((p.rating * p.reviewCount + r.rating) / (p.reviewCount + 1));
          p.reviewCount += 1;
        } else if (p && r.status === 'published' && status !== 'published' && p.reviewCount > 1) {
          p.rating = round2((p.rating * p.reviewCount - r.rating) / (p.reviewCount - 1));
          p.reviewCount -= 1;
        }
        r.status = status;
      }),
    );
  },

  deleteReview(id: string): Promise<void> {
    return request('DELETE', `/reviews/${id}`, undefined, () =>
      mockDb.update((db) => {
        db.reviews = db.reviews.filter((r) => r.id !== id);
      }),
    );
  },
};
