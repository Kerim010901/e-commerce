import type { ReactNode } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { Bell, Heart, LayoutDashboard, ListChecks, LogOut, MapPin, Package, Sparkles, User, UserCog } from 'lucide-react';
import { useI18n } from '@/i18n';
import { useAuth } from '@/context/AuthContext';
import { useData } from '@/context/DataContext';
import { useToast } from '@/context/ToastContext';
import { cn } from '@/utils/misc';
import { initials } from '@/components/layout/HeaderParts';

export default function AccountLayout() {
  const { t, num } = useI18n();
  const { user, isStaff, logout } = useAuth();
  const db = useData();
  const toast = useToast();
  const navigate = useNavigate();
  if (!user) return null;
  const unread = db.notifications.filter((n) => n.audience === user.id && !n.read).length;
  const links = [
    { to: '/account', label: t('account.overview'), icon: LayoutDashboard, end: true },
    { to: '/account/orders', label: t('account.orders'), icon: Package },
    { to: '/account/lists', label: t('account.lists'), icon: ListChecks },
    { to: '/wishlist', label: t('nav.wishlist'), icon: Heart },
    { to: '/account/loyalty', label: t('loyalty.title'), icon: Sparkles },
    { to: '/account/addresses', label: t('account.addresses'), icon: MapPin },
    { to: '/account/notifications', label: t('account.notifications'), icon: Bell, count: unread },
    { to: '/account/profile', label: t('account.profile'), icon: User },
  ];
  return (
    <div className="container-page grid gap-8 py-8 lg:grid-cols-[280px_1fr] lg:py-12">
      <aside className="lg:sticky lg:top-36 lg:self-start">
        <div className="rounded-[28px] bg-forest p-6 text-cream">
          <div className="flex items-center gap-3">
            <span className="flex size-12 items-center justify-center rounded-full bg-sage text-[15px] font-bold text-forest-950">{initials(user.name)}</span>
            <div className="min-w-0">
              <p className="truncate font-semibold">{user.name}</p>
              <p className="truncate text-[12.5px] text-cream/65">{user.email}</p>
            </div>
          </div>
          {user.role === 'customer' && (
            <p className="mt-5 flex items-center justify-between rounded-2xl bg-forest-800 px-4 py-3 text-[13px]">
              <span className="text-cream/70">{t('loyalty.balance')}</span>
              <span className="font-bold text-orange">{t('loyalty.pointsShort', { points: num(user.loyaltyPoints) })}</span>
            </p>
          )}
        </div>
        <nav className="no-scrollbar mt-4 flex gap-1.5 overflow-x-auto rounded-[24px] bg-white p-2 lg:flex-col" aria-label={t('account.title')}>
          {links.map(({ to, label, icon: Icon, end, count }) => (
            <NavLink key={to} to={to} end={end} className={({ isActive }) => cn('flex shrink-0 items-center gap-3 rounded-2xl px-4 py-2.5 text-[14px] font-semibold transition-colors', isActive ? 'bg-sage-100 text-forest' : 'text-charcoal hover:bg-sand')}>
              <Icon className="size-4 text-sage-700" />
              <span className="flex-1 whitespace-nowrap">{label}</span>
              {!!count && <span className="rounded-full bg-orange px-2 text-[11px] font-bold text-forest-950">{count}</span>}
            </NavLink>
          ))}
          {isStaff && (
            <NavLink to="/admin" className="flex shrink-0 items-center gap-3 rounded-2xl px-4 py-2.5 text-[14px] font-semibold text-forest hover:bg-sand">
              <UserCog className="size-4" /> {t('nav.adminPanel')}
            </NavLink>
          )}
          <button type="button" onClick={() => { logout(); toast.info(t('toast.loggedOut')); navigate('/'); }} className="flex shrink-0 items-center gap-3 rounded-2xl px-4 py-2.5 text-left text-[14px] font-semibold text-danger hover:bg-sand">
            <LogOut className="size-4" /> {t('nav.signOut')}
          </button>
        </nav>
      </aside>
      <div className="min-w-0">
        <Outlet />
      </div>
    </div>
  );
}

export function AccountHeading({ title, text, action }: { title: string; text?: string; action?: ReactNode }) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="font-display text-[42px] font-semibold leading-none text-forest">{title}</h1>
        {text && <p className="mt-3 max-w-xl text-[15px] text-muted">{text}</p>}
      </div>
      {action}
    </div>
  );
}
