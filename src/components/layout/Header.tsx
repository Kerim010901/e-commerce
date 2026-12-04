import { useEffect, useMemo, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { Heart, Menu, Search, ShoppingBag, Truck, X } from 'lucide-react';
import { useI18n, type TKey } from '@/i18n';
import { useCart } from '@/context/CartContext';
import { useWishlist } from '@/context/WishlistContext';
import { useData } from '@/context/DataContext';
import { useNow } from '@/hooks';
import { deliveryDays, nextAvailableSlot, slotLabel } from '@/features/delivery';
import { toISODate, addDays } from '@/utils/format';
import { cn } from '@/utils/misc';
import Logo from './Logo';
import { AccountMenu, CatalogMenu, HeaderIconLink, LanguageSwitcher, SearchBox } from './HeaderParts';
import { MobileMenu } from './MobileNav';

export const NAV_LINKS: { to: string; key: TKey; accent?: boolean }[] = [
  { to: '/shop', key: 'nav.shop' },
  { to: '/seasonal', key: 'nav.seasonal' },
  { to: '/best-sellers', key: 'nav.bestSellers' },
  { to: '/offers', key: 'nav.offers', accent: true },
  { to: '/recipes', key: 'nav.recipes' },
  { to: '/about', key: 'nav.about' },
  { to: '/contact', key: 'nav.contact' },
];

export function AnnouncementBar() {
  const db = useData();
  const { l, t } = useI18n();
  return (
    <div className="bg-forest-950 text-cream/90">
      <div className="container-page flex h-10 items-center justify-between gap-6 text-[12.5px]">
        <p className="flex min-w-0 items-center gap-2">
          <Truck className="size-4 shrink-0 text-orange" aria-hidden />
          <span className="truncate">{l(db.settings.announcement)}</span>
        </p>
        <div className="hidden shrink-0 items-center gap-5 md:flex">
          <Link to="/track" className="link-underline hover:text-cream">{t('nav.track')}</Link>
          <Link to="/faq" className="link-underline hover:text-cream">{t('nav.help')}</Link>
          <a href={`tel:${db.settings.phone.replace(/[^\d+]/g, '')}`} className="font-semibold text-cream">{db.settings.phone}</a>
        </div>
      </div>
    </div>
  );
}

function NextDelivery() {
  const db = useData();
  const { t, date } = useI18n();
  const now = useNow();
  const next = useMemo(() => nextAvailableSlot(deliveryDays(db.settings, db.settings.zones[0], db.orders, now)), [db.settings, db.orders, now]);
  if (!next) return null;
  const day = next.date === toISODate(now) ? t('delivery.today') : next.date === toISODate(addDays(now, 1)) ? t('delivery.tomorrow') : date(next.date, 'weekdayDay');
  return (
    <p className="hidden items-center gap-2 text-[12.5px] text-muted xl:flex">
      <span className="size-2 rounded-full bg-success" aria-hidden />
      {t('delivery.nearest')}: <span className="font-semibold text-forest">{day}, {slotLabel(next.slot)}</span>
    </p>
  );
}

export default function Header() {
  const { t, money } = useI18n();
  const cart = useCart();
  const wishlist = useWishlist();
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const location = useLocation();
  useEffect(() => setSearchOpen(false), [location.pathname]);

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-cream/95 backdrop-blur supports-[backdrop-filter]:bg-cream/85">
      <div className="container-page flex h-[68px] items-center gap-2 lg:h-20 lg:gap-8">
        <button type="button" onClick={() => setMenuOpen(true)} className="-ml-2 inline-flex size-10 items-center justify-center rounded-full text-forest hover:bg-sand lg:hidden" aria-label={t('nav.menu')}>
          <Menu className="size-5" />
        </button>
        <Logo />
        <SearchBox className="mx-auto hidden w-full max-w-[560px] flex-1 md:block" />
        <div className="ml-auto flex items-center gap-0.5 md:ml-0">
          <button type="button" onClick={() => setSearchOpen((s) => !s)} className="inline-flex size-10 items-center justify-center rounded-full text-forest hover:bg-sand md:hidden" aria-label={t('search.label')} aria-expanded={searchOpen}>
            {searchOpen ? <X className="size-5" /> : <Search className="size-5" />}
          </button>
          <div className="hidden sm:block">
            <LanguageSwitcher />
          </div>
          <div className="hidden sm:block">
            <AccountMenu />
          </div>
          <span className="hidden sm:inline-flex">
            <HeaderIconLink to="/wishlist" label={t('nav.wishlist')} count={wishlist.ids.length}>
              <Heart className="size-[19px]" />
            </HeaderIconLink>
          </span>
          <button
            type="button"
            onClick={cart.openDrawer}
            className="relative ml-1 inline-flex h-10 items-center gap-2 rounded-full bg-forest pl-3 pr-3 text-cream transition-colors hover:bg-forest-800 lg:pr-4"
            aria-label={t('cart.openCart', { count: cart.count })}
          >
            <ShoppingBag className="size-[18px]" />
            <span className="text-[13px] font-bold tabular-nums">{cart.count}</span>
            <span className="hidden border-l border-cream/25 pl-2 text-[13px] font-semibold tabular-nums lg:inline">{money(cart.totals.subtotal)}</span>
          </button>
        </div>
      </div>

      {searchOpen && (
        <div className="container-page pb-3 md:hidden">
          <SearchBox autoFocus onDone={() => setSearchOpen(false)} />
        </div>
      )}

      <div className="relative hidden border-t border-line/70 lg:block">
        <div className="container-page flex h-12 items-center gap-1">
          <CatalogMenu />
          <nav className="ml-3 flex items-center gap-0.5" aria-label={t('nav.main')}>
            {NAV_LINKS.map((n) => (
              <NavLink
                key={n.to}
                to={n.to}
                className={({ isActive }) =>
                  cn(
                    'relative rounded-full px-3.5 py-1.5 text-[13.5px] font-semibold transition-colors',
                    isActive ? 'bg-white text-forest shadow-[0_0_0_1px_var(--color-line)]' : 'text-charcoal/80 hover:text-forest',
                  )
                }
              >
                {t(n.key)}
                {n.accent && <span className="absolute right-1.5 top-1 size-1.5 rounded-full bg-orange" aria-hidden />}
              </NavLink>
            ))}
          </nav>
          <div className="ml-auto">
            <NextDelivery />
          </div>
        </div>
      </div>

      <MobileMenu open={menuOpen} onClose={() => setMenuOpen(false)} />
    </header>
  );
}
