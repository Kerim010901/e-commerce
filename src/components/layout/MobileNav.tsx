import { useEffect } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { Heart, Home, LayoutGrid, ShoppingBag, User } from 'lucide-react';
import { LANGS, useI18n, type TKey } from '@/i18n';
import { useAuth } from '@/context/AuthContext';
import { useCart } from '@/context/CartContext';
import { useWishlist } from '@/context/WishlistContext';
import { useData } from '@/context/DataContext';
import { useCatalog } from '@/hooks/useCatalog';
import { Drawer } from '@/components/ui/Overlay';
import { cn } from '@/utils/misc';
import Logo from './Logo';

const LINKS: { to: string; key: TKey }[] = [
  { to: '/shop', key: 'nav.shop' },
  { to: '/seasonal', key: 'nav.seasonal' },
  { to: '/best-sellers', key: 'nav.bestSellers' },
  { to: '/offers', key: 'nav.offers' },
  { to: '/recipes', key: 'nav.recipes' },
  { to: '/track', key: 'nav.track' },
  { to: '/about', key: 'nav.about' },
  { to: '/contact', key: 'nav.contact' },
  { to: '/faq', key: 'nav.help' },
];

export function MobileMenu({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t, l, lang, setLang } = useI18n();
  const { user, isStaff } = useAuth();
  const { categories } = useCatalog();
  const db = useData();
  const location = useLocation();
  useEffect(() => {
    if (open) onClose();
    // close when navigating
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.pathname]);

  return (
    <Drawer open={open} onClose={onClose} side="left" widthClass="max-w-[340px]" title={<Logo />}>
      <div className="px-5 py-5">
        <div className="mb-6 grid grid-cols-3 gap-1.5 rounded-full bg-sand p-1">
          {LANGS.map((x) => (
            <button key={x.code} type="button" onClick={() => setLang(x.code)} className={cn('h-9 rounded-full text-[13px] font-bold', lang === x.code ? 'bg-forest text-cream' : 'text-forest')}>
              {x.short}
            </button>
          ))}
        </div>
        <Link to={user ? '/account' : '/login'} className="mb-6 flex items-center gap-3 rounded-2xl bg-white p-4">
          <span className="flex size-10 items-center justify-center rounded-full bg-sage text-forest-950"><User className="size-5" /></span>
          <span>
            <span className="block text-[14.5px] font-bold text-forest">{user ? user.name : t('nav.signIn')}</span>
            <span className="text-[12.5px] text-muted">{user ? t('account.title') : t('auth.loginSubtitleShort')}</span>
          </span>
        </Link>
        {isStaff && (
          <Link to="/admin" className="mb-6 block rounded-2xl bg-forest px-4 py-3 text-center text-[14px] font-bold text-cream">
            {t('nav.adminPanel')}
          </Link>
        )}
        <nav aria-label={t('nav.main')}>
          <ul className="divide-y divide-line border-y border-line">
            {LINKS.map((n) => (
              <li key={n.to}>
                <NavLink to={n.to} className={({ isActive }) => cn('block py-3 text-[16px] font-semibold', isActive ? 'text-orange-700' : 'text-forest')}>
                  {t(n.key)}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
        <p className="eyebrow mb-3 mt-7 text-muted">{t('nav.categories')}</p>
        <ul className="grid grid-cols-2 gap-2">
          {categories.map((c) => (
            <li key={c.id}>
              <Link to={`/category/${c.slug}`} className="flex items-center gap-2 rounded-xl bg-white p-2 text-[13px] font-semibold text-charcoal">
                <img src={c.image} alt="" className="size-8 rounded-lg object-cover" loading="lazy" />
                <span className="line-clamp-2 leading-tight">{l(c.name)}</span>
              </Link>
            </li>
          ))}
        </ul>
        <div className="mt-8 rounded-2xl bg-sand p-4 text-[13px] text-muted">
          <p className="font-semibold text-forest">{db.settings.phone}</p>
          <p>{l(db.settings.workingHours)}</p>
        </div>
      </div>
    </Drawer>
  );
}

/** Bottom tab bar for phones — keeps cart and account one tap away. */
export function MobileTabBar() {
  const { t } = useI18n();
  const cart = useCart();
  const wishlist = useWishlist();
  const { user } = useAuth();
  const items = [
    { to: '/', label: t('nav.home'), icon: Home, end: true },
    { to: '/categories', label: t('nav.catalog'), icon: LayoutGrid },
    { to: '/cart', label: t('nav.cart'), icon: ShoppingBag, count: cart.count },
    { to: '/wishlist', label: t('nav.wishlist'), icon: Heart, count: wishlist.ids.length },
    { to: user ? '/account' : '/login', label: t('nav.account'), icon: User },
  ];
  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-cream/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden" aria-label={t('nav.quick')}>
      <ul className="grid grid-cols-5">
        {items.map(({ to, label, icon: Icon, count, end }) => (
          <li key={label}>
            <NavLink to={to} end={end} className={({ isActive }) => cn('relative flex h-16 flex-col items-center justify-center gap-1 text-[10.5px] font-semibold', isActive ? 'text-forest' : 'text-muted')}>
              {({ isActive }) => (
                <>
                  <span className={cn('flex h-7 w-12 items-center justify-center rounded-full transition-colors', isActive && 'bg-sage-100')}>
                    <Icon className="size-[19px]" />
                  </span>
                  <span className="max-w-full truncate px-1">{label}</span>
                  {!!count && <span className="absolute left-1/2 top-2 ml-2 flex h-4 min-w-4 items-center justify-center rounded-full bg-orange px-1 text-[10px] font-bold text-forest-950">{count}</span>}
                </>
              )}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
