import { useRef, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Star } from 'lucide-react';
import type { Product } from '@/types';
import { useI18n } from '@/i18n';
import { useCatalog } from '@/hooks/useCatalog';
import { finalPrice, isOnSale, stockState } from '@/features/catalog';
import { cn } from '@/utils/misc';
import { Badge, Price } from '@/components/ui/Display';
import { AddToCartControl, WishlistButton } from './ProductActions';

interface CardProps {
  product: Product;
  tone?: 'light' | 'dark';
  className?: string;
  priority?: boolean;
}

export function ProductCard({ product, tone = 'light', className, priority }: CardProps) {
  const { t, l, unit, num } = useI18n();
  const { brandById } = useCatalog();
  const brand = brandById.get(product.brandId);
  const state = stockState(product);
  const href = `/product/${product.slug}`;
  const dark = tone === 'dark';

  return (
    <article className={cn('group relative flex flex-col', className)}>
      <div className={cn('relative aspect-[4/5] overflow-hidden rounded-[22px]', dark ? 'bg-forest-800' : 'bg-sand')}>
        <Link to={href} aria-label={l(product.name)} tabIndex={-1}>
          <img
            src={product.images[0]}
            alt={l(product.name)}
            loading={priority ? 'eager' : 'lazy'}
            decoding="async"
            className={cn('img-zoom size-full object-cover', state === 'out' && 'opacity-60 grayscale-[35%]')}
          />
        </Link>
        <div className="pointer-events-none absolute left-3 top-3 flex flex-col items-start gap-1.5">
          {isOnSale(product) && <Badge tone="orange">−{product.discountPercent}%</Badge>}
          {product.tags.includes('organic') && <Badge tone="cream">{t('tags.organic')}</Badge>}
          {product.tags.includes('new') && !isOnSale(product) && <Badge tone="forest">{t('tags.new')}</Badge>}
        </div>
        <WishlistButton product={product} className="absolute right-3 top-3" />
        {state !== 'in' && (
          <span
            className={cn(
              'pointer-events-none absolute bottom-3 left-3 rounded-full px-3 py-1 text-[11.5px] font-bold',
              state === 'out' ? 'bg-charcoal/85 text-cream' : 'bg-cream/95 text-orange-700',
            )}
          >
            {state === 'out' ? t('stock.out') : t('stock.lowCount', { count: product.stock })}
          </span>
        )}
      </div>

      <div className="mt-3.5 flex flex-1 flex-col px-0.5">
        <div className={cn('flex items-center justify-between gap-2 text-[10.5px] font-bold uppercase tracking-[0.16em]', dark ? 'text-sage-200' : 'text-muted')}>
          <span className="truncate">{brand?.name}</span>
          {product.rating > 0 && (
            <span className="flex shrink-0 items-center gap-1 text-[12px] font-semibold normal-case tracking-normal">
              <Star className="size-3 text-orange" fill="currentColor" strokeWidth={0} aria-hidden />
              {num(product.rating, 1)}
            </span>
          )}
        </div>
        <h3 className={cn('mt-1.5 line-clamp-2 text-[15px] font-semibold leading-snug', dark ? 'text-cream' : 'text-charcoal')}>
          <Link to={href} className="hover:underline hover:decoration-1 hover:underline-offset-4">
            {l(product.name)}
          </Link>
        </h3>
        <p className={cn('mt-1 text-[12.5px]', dark ? 'text-cream/60' : 'text-muted')}>{unit(product.unit, product.unitSize)}</p>
        <div className="mt-auto flex items-end justify-between gap-2 pt-3">
          <Price price={finalPrice(product)} original={isOnSale(product) ? product.price : undefined} tone={dark ? 'light' : 'dark'} />
          <AddToCartControl product={product} tone={tone} />
        </div>
      </div>
    </article>
  );
}

export function ProductGrid({ products, className, columns = 'default' }: { products: Product[]; className?: string; columns?: 'default' | 'wide' | 'narrow' }) {
  return (
    <div
      className={cn(
        'grid grid-cols-2 gap-x-4 gap-y-9 sm:gap-x-6',
        columns === 'default' && 'md:grid-cols-3 xl:grid-cols-4',
        columns === 'wide' && 'md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5',
        columns === 'narrow' && 'md:grid-cols-3',
        className,
      )}
    >
      {products.map((p, i) => (
        <ProductCard key={p.id} product={p} priority={i < 4} />
      ))}
    </div>
  );
}

/** Horizontal, scroll-snapping product row with working arrow controls. */
export function ProductRail({ products, tone = 'light', header }: { products: Product[]; tone?: 'light' | 'dark'; header?: ReactNode }) {
  const { t } = useI18n();
  const ref = useRef<HTMLDivElement>(null);
  const scroll = (dir: 1 | -1) => ref.current?.scrollBy({ left: dir * ref.current.clientWidth * 0.8, behavior: 'smooth' });
  const arrow = cn(
    'inline-flex size-11 items-center justify-center rounded-full border transition-colors',
    tone === 'dark' ? 'border-cream/25 text-cream hover:bg-cream hover:text-forest' : 'border-line bg-white text-forest hover:border-forest',
  );
  return (
    <div>
      <div className="mb-6 flex items-end justify-between gap-4">
        <div className="flex-1">{header}</div>
        <div className="hidden gap-2 sm:flex">
          <button type="button" className={arrow} onClick={() => scroll(-1)} aria-label={t('common.previous')}>
            <ArrowLeft className="size-4" />
          </button>
          <button type="button" className={arrow} onClick={() => scroll(1)} aria-label={t('common.next')}>
            <ArrowRight className="size-4" />
          </button>
        </div>
      </div>
      <div ref={ref} className="no-scrollbar -mx-4 flex snap-x snap-mandatory gap-5 overflow-x-auto scroll-smooth px-4 pb-2 sm:-mx-0 sm:px-0">
        {products.map((p) => (
          <ProductCard key={p.id} product={p} tone={tone} className="w-[46%] shrink-0 snap-start sm:w-[31%] lg:w-[23.5%]" />
        ))}
      </div>
    </div>
  );
}
