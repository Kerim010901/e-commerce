import { Heart, ShoppingBag } from 'lucide-react';
import { useI18n } from '@/i18n';
import { useWishlist } from '@/context/WishlistContext';
import { useCart } from '@/context/CartContext';
import { useToast } from '@/context/ToastContext';
import { useCatalog } from '@/hooks/useCatalog';
import { useTitle } from '@/hooks';
import { EmptyState, PageHeader } from '@/components/ui/Display';
import { Button, ButtonLink } from '@/components/ui/Button';
import { ProductGrid } from '@/components/product/ProductCard';

export default function WishlistPage() {
  const { t } = useI18n();
  const wishlist = useWishlist();
  const cart = useCart();
  const toast = useToast();
  const { productById } = useCatalog();
  useTitle(t('nav.wishlist'));
  const products = wishlist.ids.map((id) => productById.get(id)).filter((p): p is NonNullable<typeof p> => !!p && p.status === 'active');

  const addAll = () => {
    const added = products.filter((p) => p.stock > 0 && cart.add(p.id) > 0).length;
    if (added) toast.success(t('wishlist.addedAll', { count: added }), { label: t('cart.view'), onClick: cart.openDrawer });
    else toast.info(t('recipes.nothingAdded'));
  };

  return (
    <>
      <PageHeader crumbs={[{ label: t('nav.wishlist') }]} title={t('wishlist.title')} text={t('wishlist.text')}>
        {products.length > 0 && (
          <div className="flex flex-wrap gap-3">
            <Button onClick={addAll} icon={<ShoppingBag className="size-4" />}>{t('wishlist.addAll')}</Button>
            <Button variant="outline" onClick={() => { wishlist.clear(); toast.info(t('wishlist.cleared')); }}>{t('wishlist.clear')}</Button>
          </div>
        )}
      </PageHeader>
      <div className="container-page py-12 lg:py-16">
        {products.length === 0 ? (
          <EmptyState icon={<Heart className="size-7" />} title={t('wishlist.emptyTitle')} text={t('wishlist.emptyText')} action={<ButtonLink to="/shop">{t('common.startShopping')}</ButtonLink>} />
        ) : (
          <ProductGrid products={products} />
        )}
      </div>
    </>
  );
}
