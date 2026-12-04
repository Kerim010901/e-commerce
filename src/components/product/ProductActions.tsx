import { Heart, Plus, Repeat2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { Product } from '@/types';
import { useCart } from '@/context/CartContext';
import { useWishlist } from '@/context/WishlistContext';
import { useToast } from '@/context/ToastContext';
import { useI18n } from '@/i18n';
import { cn } from '@/utils/misc';
import { QuantityStepper } from '@/components/ui/Display';

export function useAddToCart() {
  const cart = useCart();
  const toast = useToast();
  const { t, l } = useI18n();
  return (product: Product, quantity = 1) => {
    const added = cart.add(product.id, quantity);
    if (added > 0) {
      toast.success(t('toast.addedToCart', { name: l(product.name) }), { label: t('cart.view'), onClick: cart.openDrawer });
    } else {
      toast.error(product.stock <= 0 ? t('toast.outOfStock') : t('toast.maxStock', { count: product.stock }));
    }
    return added;
  };
}

/** Compact add-to-cart control used on product cards: `+` turns into a stepper once in the cart. */
export function AddToCartControl({ product, tone = 'light' }: { product: Product; tone?: 'light' | 'dark' }) {
  const cart = useCart();
  const { t, l } = useI18n();
  const add = useAddToCart();
  const qty = cart.quantityOf(product.id);

  if (product.stock <= 0) {
    return (
      <Link
        to={`/product/${product.slug}#substitutes`}
        className={cn(
          'inline-flex h-10 items-center gap-1.5 rounded-full px-3.5 text-[12.5px] font-semibold transition-colors',
          tone === 'dark' ? 'bg-cream/10 text-cream hover:bg-cream/20' : 'bg-sand text-forest hover:bg-sage-100',
        )}
      >
        <Repeat2 className="size-3.5" aria-hidden />
        {t('product.alternatives')}
      </Link>
    );
  }
  if (qty > 0) {
    return (
      <QuantityStepper
        size="sm"
        tone="forest"
        value={qty}
        max={product.stock}
        onChange={(v) => cart.setQuantity(product.id, v)}
        label={t('cart.quantityFor', { name: l(product.name) })}
      />
    );
  }
  return (
    <button
      type="button"
      onClick={() => add(product)}
      aria-label={t('product.addToCartNamed', { name: l(product.name) })}
      title={t('product.addToCart')}
      className={cn(
        'inline-flex size-10 items-center justify-center rounded-full transition-all duration-200 hover:scale-105 active:scale-95',
        tone === 'dark' ? 'bg-orange text-forest-950 hover:bg-[#e2a771]' : 'bg-forest text-cream hover:bg-forest-800',
      )}
    >
      <Plus className="size-[18px]" strokeWidth={2.4} />
    </button>
  );
}

export function WishlistButton({ product, className, variant = 'floating' }: { product: Product; className?: string; variant?: 'floating' | 'inline' }) {
  const wishlist = useWishlist();
  const toast = useToast();
  const { t, l } = useI18n();
  const active = wishlist.has(product.id);
  const onClick = () => {
    const added = wishlist.toggle(product.id);
    if (added) toast.success(t('toast.wishlistAdded', { name: l(product.name) }), { label: t('nav.wishlist'), to: '/wishlist' });
    else toast.info(t('toast.wishlistRemoved', { name: l(product.name) }));
  };
  const label = active ? t('product.removeFromWishlist') : t('product.addToWishlist');
  if (variant === 'inline') {
    return (
      <button
        type="button"
        onClick={onClick}
        aria-pressed={active}
        aria-label={label}
        className={cn(
          'inline-flex h-[52px] items-center justify-center gap-2 rounded-full border px-5 text-sm font-semibold transition-colors',
          active ? 'border-orange bg-orange-50 text-orange-700' : 'border-line bg-white text-forest hover:border-forest',
          className,
        )}
      >
        <Heart className="size-[18px]" fill={active ? 'currentColor' : 'none'} />
        <span className="hidden sm:inline">{active ? t('product.inWishlist') : t('product.saveForLater')}</span>
      </button>
    );
  }
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      aria-label={label}
      title={label}
      className={cn(
        'inline-flex size-9 items-center justify-center rounded-full bg-cream/95 shadow-soft backdrop-blur transition-transform hover:scale-110',
        active ? 'text-orange-700' : 'text-forest',
        className,
      )}
    >
      <Heart className="size-[17px]" fill={active ? 'currentColor' : 'none'} strokeWidth={2} />
    </button>
  );
}
