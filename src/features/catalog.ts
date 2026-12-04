import type { Brand, Category, Lang, Product, ProductTag } from '@/types';
import { round2 } from '@/utils/format';

export const finalPrice = (p: Pick<Product, 'price' | 'discountPercent'>): number =>
  round2(p.price * (1 - (p.discountPercent ?? 0) / 100));

export const isOnSale = (p: Product): boolean => (p.discountPercent ?? 0) > 0;

export type StockState = 'in' | 'low' | 'out';
export const stockState = (p: Product): StockState =>
  p.stock <= 0 ? 'out' : p.stock <= p.lowStockThreshold ? 'low' : 'in';

/** Lower-cases and strips diacritics so `yertudana` finds `Ýertudana` and `ezh` style typing works. */
export function normalize(value: string): string {
  return value
    .toLowerCase()
    .replace(/ä/g, 'a').replace(/ç/g, 'c').replace(/ň/g, 'n').replace(/ö/g, 'o')
    .replace(/ş/g, 's').replace(/ü/g, 'u').replace(/ý/g, 'y').replace(/ž/g, 'z').replace(/ё/g, 'е')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .trim();
}

export type SortKey = 'popular' | 'newest' | 'priceAsc' | 'priceDesc' | 'rating';

export interface ProductQuery {
  q?: string;
  categoryIds?: string[];
  brandIds?: string[];
  minPrice?: number;
  maxPrice?: number;
  onSale?: boolean;
  inStock?: boolean;
  tags?: ProductTag[];
  sort?: SortKey;
}

interface Ctx {
  brands: Brand[];
  categories: Category[];
}

/** Relevance score of a product for a free-text query across all three languages. */
export function matchScore(p: Product, query: string, ctx: Ctx): number {
  const q = normalize(query);
  if (!q) return 1;
  const brand = ctx.brands.find((b) => b.id === p.brandId);
  const cat = ctx.categories.find((c) => c.id === p.categoryId);
  const names = (Object.values(p.name) as string[]).map(normalize);
  let score = 0;
  for (const n of names) {
    if (n === q) score = Math.max(score, 100);
    else if (n.startsWith(q)) score = Math.max(score, 80);
    else if (n.split(/\s+/).some((w) => w.startsWith(q))) score = Math.max(score, 60);
    else if (n.includes(q)) score = Math.max(score, 40);
  }
  if (brand && normalize(brand.name).includes(q)) score = Math.max(score, 30);
  if (cat && (Object.values(cat.name) as string[]).some((n) => normalize(n).includes(q))) score = Math.max(score, 25);
  if (p.sku.toLowerCase() === q) score = 100;
  if (!score && (Object.values(p.description) as string[]).some((d) => normalize(d).includes(q))) score = 10;
  return score;
}

export function queryProducts(products: Product[], query: ProductQuery, ctx: Ctx): Product[] {
  const q = query.q?.trim() ?? '';
  const scored = products
    .filter((p) => p.status === 'active')
    .filter((p) => !query.categoryIds?.length || query.categoryIds.includes(p.categoryId))
    .filter((p) => !query.brandIds?.length || query.brandIds.includes(p.brandId))
    .filter((p) => query.minPrice === undefined || finalPrice(p) >= query.minPrice)
    .filter((p) => query.maxPrice === undefined || finalPrice(p) <= query.maxPrice)
    .filter((p) => !query.onSale || isOnSale(p))
    .filter((p) => !query.inStock || p.stock > 0)
    .filter((p) => !query.tags?.length || query.tags.every((t) => p.tags.includes(t)))
    .map((p) => ({ p, score: q ? matchScore(p, q, ctx) : 1 }))
    .filter((x) => x.score > 0);

  const sort = query.sort ?? (q ? undefined : 'popular');
  scored.sort((a, b) => {
    if (!sort) return b.score - a.score || b.p.soldCount - a.p.soldCount;
    switch (sort) {
      case 'priceAsc': return finalPrice(a.p) - finalPrice(b.p);
      case 'priceDesc': return finalPrice(b.p) - finalPrice(a.p);
      case 'newest': return b.p.createdAt.localeCompare(a.p.createdAt);
      case 'rating': return b.p.rating - a.p.rating || b.p.reviewCount - a.p.reviewCount;
      default: return b.p.soldCount - a.p.soldCount;
    }
  });
  // Available items first, so shoppers do not land on a wall of sold-out products.
  return scored.map((x) => x.p).sort((a, b) => Number(b.stock > 0) - Number(a.stock > 0));
}

/** Substitution suggestions for an unavailable product: same category, in stock, closest in price. */
export function substitutesFor(product: Product, products: Product[], limit = 4): Product[] {
  const base = finalPrice(product);
  const pool = products.filter((p) => p.id !== product.id && p.status === 'active' && p.stock > 0);
  const sameCat = pool
    .filter((p) => p.categoryId === product.categoryId)
    .sort((a, b) => {
      const sharedA = a.tags.filter((t) => product.tags.includes(t)).length;
      const sharedB = b.tags.filter((t) => product.tags.includes(t)).length;
      return sharedB - sharedA || Math.abs(finalPrice(a) - base) - Math.abs(finalPrice(b) - base);
    });
  if (sameCat.length >= limit) return sameCat.slice(0, limit);
  const extra = pool
    .filter((p) => p.categoryId !== product.categoryId && p.seasons.some((s) => product.seasons.includes(s)))
    .sort((a, b) => b.rating - a.rating);
  return [...sameCat, ...extra].slice(0, limit);
}

export function relatedProducts(product: Product, products: Product[], limit = 4): Product[] {
  return products
    .filter((p) => p.id !== product.id && p.status === 'active' && p.categoryId === product.categoryId)
    .sort((a, b) => Number(b.stock > 0) - Number(a.stock > 0) || b.soldCount - a.soldCount)
    .slice(0, limit);
}

export const localized = (text: Record<Lang, string>, lang: Lang) => text[lang] || text.en;
