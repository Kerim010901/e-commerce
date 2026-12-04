import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Navigate, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  BarChart3, Bell, Boxes, ClipboardList, CreditCard, ExternalLink, LayoutDashboard, LogOut, Menu, MessageSquareText, Package,
  Settings, ShieldCheck, Tags, TicketPercent, Truck, Users, Warehouse, X, type LucideIcon,
} from 'lucide-react';
import type { Permission } from '@/types';
import { useI18n, type TKey } from '@/i18n';
import { useAuth } from '@/context/AuthContext';
import { useData } from '@/context/DataContext';
import { useToast } from '@/context/ToastContext';
import { useClickOutside, useScrollLock } from '@/hooks';
import { accountService } from '@/services/account.service';
import { cn } from '@/utils/misc';
import { LogoMark } from '@/components/layout/Logo';
import { LanguageSwitcher, initials } from '@/components/layout/HeaderParts';
import { useNotificationText } from '@/components/order/NotificationText';

interface NavItem { to: string; key: TKey; icon: LucideIcon; perm: Permission }
export const ADMIN_NAV: { group: TKey; items: NavItem[] }[] = [
  { group: 'admin.groups.overview', items: [{ to: '/admin/dashboard', key: 'admin.nav.dashboard', icon: LayoutDashboard, perm: 'dashboard' }] },
  {
    group: 'admin.groups.catalog',
    items: [
      { to: '/admin/products', key: 'admin.nav.products', icon: Package, perm: 'products' },
      { to: '/admin/catalog', key: 'admin.nav.catalog', icon: Tags, perm: 'categories' },
      { to: '/admin/inventory', key: 'admin.nav.inventory', icon: Warehouse, perm: 'inventory' },
      { to: '/admin/suppliers', key: 'admin.nav.suppliers', icon: Boxes, perm: 'suppliers' },
    ],
  },
  {
    group: 'admin.groups.sales',
    items: [
      { to: '/admin/orders', key: 'admin.nav.orders', icon: ClipboardList, perm: 'orders' },
      { to: '/admin/payments', key: 'admin.nav.payments', icon: CreditCard, perm: 'payments' },
      { to: '/admin/coupons', key: 'admin.nav.coupons', icon: TicketPercent, perm: 'coupons' },
      { to: '/admin/reports', key: 'admin.nav.reports', icon: BarChart3, perm: 'reports' },
    ],
  },
  {
    group: 'admin.groups.people',
    items: [
      { to: '/admin/customers', key: 'admin.nav.customers', icon: Users, perm: 'customers' },
      { to: '/admin/reviews', key: 'admin.nav.reviews', icon: MessageSquareText, perm: 'reviews' },
      { to: '/admin/delivery', key: 'admin.nav.delivery', icon: Truck, perm: 'delivery' },
      { to: '/admin/staff', key: 'admin.nav.staff', icon: ShieldCheck, perm: 'staff' },
      { to: '/admin/settings', key: 'admin.nav.settings', icon: Settings, perm: 'settings' },
    ],
  },
];

function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
  const { t, l } = useI18n();
  const { user, can } = useAuth();
  const db = useData();
  const role = db.staffRoles.find((r) => r.id === user?.staffRoleId);
  const pending = db.orders.filter((o) => o.status === 'pending').length;
  const pendingReviews = db.reviews.filter((r) => r.status === 'pending').length;
  return (
    <div className="flex h-full flex-col bg-forest-950 text-cream">
      <Link to="/admin" onClick={onNavigate} className="flex items-center gap-3 px-6 py-6">
        <LogoMark className="size-9" light />
        <span>
          <span className="block font-display text-[22px] font-semibold leading-none tracking-[0.18em]">FRESORA</span>
          <span className="text-[11px] font-semibold uppercase tracking-[0.2em] text-sage-200">{t('admin.backOffice')}</span>
        </span>
      </Link>
      <nav className="flex-1 space-y-6 overflow-y-auto px-3 pb-6" aria-label={t('nav.adminPanel')}>
        {ADMIN_NAV.map((g) => {
          const items = g.items.filter((i) => can(i.perm));
          if (!items.length) return null;
          return (
            <div key={g.group}>
              <p className="eyebrow mb-2 px-3 text-cream/40">{t(g.group)}</p>
              <ul className="space-y-0.5">
                {items.map(({ to, key, icon: Icon }) => {
                  const badge = to === '/admin/orders' ? pending : to === '/admin/reviews' ? pendingReviews : 0;
                  return (
                    <li key={to}>
                      <NavLink to={to} onClick={onNavigate} className={({ isActive }) => cn('flex items-center gap-3 rounded-xl px-3 py-2.5 text-[14px] font-semibold transition-colors', isActive ? 'bg-cream text-forest' : 'text-cream/75 hover:bg-forest-800 hover:text-cream')}>
                        <Icon className="size-[17px]" />
                        <span className="flex-1">{t(key)}</span>
                        {badge > 0 && <span className="rounded-full bg-orange px-2 text-[11px] font-bold text-forest-950">{badge}</span>}
                      </NavLink>
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })}
      </nav>
      <div className="border-t border-cream/10 p-4">
        <div className="flex items-center gap-3">
          <span className="flex size-9 items-center justify-center rounded-full bg-sage text-[12px] font-bold text-forest-950">{initials(user?.name ?? '')}</span>
          <div className="min-w-0">
            <p className="truncate text-[13.5px] font-semibold">{user?.name}</p>
            <p className="truncate text-[12px] text-cream/55">{l(role?.name)}</p>
          </div>
        </div>
      </div>
    </div>
  );
}

function NotificationsBell() {
  const { t, date } = useI18n();
  const db = useData();
  const text = useNotificationText();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useClickOutside(ref, () => setOpen(false), open);
  const items = db.notifications.filter((n) => n.audience === 'admin');
  const unread = items.filter((n) => !n.read).length;
  return (
    <div ref={ref} className="relative">
      <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-label={t('account.notifications')} className="relative inline-flex size-10 items-center justify-center rounded-full text-forest hover:bg-sand">
        <Bell className="size-[19px]" />
        {unread > 0 && <span className="absolute right-1 top-1 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-orange px-1 text-[10.5px] font-bold text-forest-950">{unread}</span>}
      </button>
      {open && (
        <div className="animate-pop absolute right-0 top-[calc(100%+6px)] z-50 w-[min(92vw,380px)] overflow-hidden rounded-2xl border border-line bg-white shadow-lift">
          <div className="flex items-center justify-between border-b border-line px-4 py-3">
            <p className="text-[14px] font-bold text-forest">{t('account.notifications')}</p>
            {unread > 0 && <button type="button" onClick={() => accountService.markAllRead('admin')} className="text-[12.5px] font-semibold text-forest hover:underline">{t('notifications.markAll')}</button>}
          </div>
          <ul className="max-h-[60vh] divide-y divide-line overflow-y-auto">
            {items.length === 0 && <li className="p-6 text-center text-[13px] text-muted">{t('notifications.empty')}</li>}
            {items.slice(0, 30).map((n) => (
              <li key={n.id}>
                <button type="button" onClick={() => { accountService.markNotificationRead(n.id); setOpen(false); if (n.link) navigate(n.link); }} className={cn('flex w-full gap-3 px-4 py-3 text-left hover:bg-sand/60', !n.read && 'bg-orange-50/60')}>
                  <span className={cn('mt-1.5 size-2 shrink-0 rounded-full', n.read ? 'bg-line' : 'bg-orange')} />
                  <span>
                    <span className="block text-[13px] leading-snug">{text(n)}</span>
                    <span className="text-[11.5px] text-muted">{date(n.createdAt, 'dateTime')}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

export default function AdminLayout() {
  const { t } = useI18n();
  const { logout } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  useScrollLock(mobileOpen);
  useEffect(() => setMobileOpen(false), [location.pathname]);

  return (
    <div className="min-h-screen bg-cream lg:pl-[268px]">
      <aside className="fixed inset-y-0 left-0 hidden w-[268px] lg:block"><Sidebar /></aside>
      {mobileOpen && (
        <div className="fixed inset-0 z-[60] lg:hidden">
          <div className="animate-fade-in absolute inset-0 bg-forest-950/50" onClick={() => setMobileOpen(false)} />
          <div className="animate-slide-in-left absolute inset-y-0 left-0 w-[280px]">
            <Sidebar onNavigate={() => setMobileOpen(false)} />
            <button type="button" onClick={() => setMobileOpen(false)} className="absolute right-3 top-6 rounded-full p-2 text-cream hover:bg-forest-800" aria-label={t('common.close')}><X className="size-5" /></button>
          </div>
        </div>
      )}
      <header className="sticky top-0 z-40 border-b border-line bg-cream/95 backdrop-blur">
        <div className="flex h-16 items-center gap-3 px-4 sm:px-6 lg:px-8">
          <button type="button" onClick={() => setMobileOpen(true)} className="-ml-2 rounded-full p-2 text-forest hover:bg-sand lg:hidden" aria-label={t('nav.menu')}><Menu className="size-5" /></button>
          <p className="hidden text-[13px] text-muted sm:block">{t('admin.greeting')}</p>
          <div className="ml-auto flex items-center gap-1">
            <Link to="/" className="hidden items-center gap-2 rounded-full px-3 py-2 text-[13px] font-semibold text-forest hover:bg-sand sm:inline-flex"><ExternalLink className="size-4" />{t('admin.viewStore')}</Link>
            <LanguageSwitcher />
            <NotificationsBell />
            <button type="button" onClick={() => { logout(); toast.info(t('toast.loggedOut')); navigate('/login'); }} className="inline-flex size-10 items-center justify-center rounded-full text-danger hover:bg-sand" aria-label={t('nav.signOut')} title={t('nav.signOut')}>
              <LogOut className="size-[18px]" />
            </button>
          </div>
        </div>
      </header>
      <main className="px-4 py-8 sm:px-6 lg:px-8">
        <Outlet />
      </main>
    </div>
  );
}

/** `/admin` → first section this role is allowed to open. */
export function AdminHomeRedirect() {
  const { can } = useAuth();
  const first = ADMIN_NAV.flatMap((g) => g.items).find((i) => can(i.perm));
  return <Navigate to={first?.to ?? '/'} replace />;
}
