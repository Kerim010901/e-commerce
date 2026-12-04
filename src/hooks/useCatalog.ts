import { useMemo } from 'react';
import { useData } from '@/context/DataContext';

/** Lookup maps and sorted collections derived from the catalog. */
export function useCatalog() {
  const db = useData();
  return useMemo(() => {
    const categories = [...db.categories].sort((a, b) => a.sortOrder - b.sortOrder);
    const active = db.products.filter((p) => p.status === 'active');
    const countByCategory = new Map<string, number>();
    active.forEach((p) => countByCategory.set(p.categoryId, (countByCategory.get(p.categoryId) ?? 0) + 1));
    return {
      products: db.products,
      active,
      categories,
      brands: db.brands,
      productById: new Map(db.products.map((p) => [p.id, p])),
      brandById: new Map(db.brands.map((b) => [b.id, b])),
      categoryById: new Map(db.categories.map((c) => [c.id, c])),
      categoryBySlug: new Map(db.categories.map((c) => [c.slug, c])),
      countByCategory,
    };
  }, [db.categories, db.products, db.brands]);
}
