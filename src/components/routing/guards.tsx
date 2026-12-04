import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import type { Permission } from '@/types';
import { useAuth } from '@/context/AuthContext';
import { useI18n } from '@/i18n';
import { ButtonLink } from '@/components/ui/Button';

function loginRedirect(path: string) {
  return `/login?next=${encodeURIComponent(path)}`;
}

/** Customer area: any signed-in user. */
export function RequireAuth({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const loc = useLocation();
  if (!user) return <Navigate to={loginRedirect(loc.pathname + loc.search)} replace />;
  return <>{children}</>;
}

/** Back office: administrators and staff only. */
export function RequireStaff({ children }: { children: ReactNode }) {
  const { user, isStaff } = useAuth();
  const loc = useLocation();
  if (!user) return <Navigate to={loginRedirect(loc.pathname + loc.search)} replace />;
  if (!isStaff) return <AccessDenied fullPage />;
  return <>{children}</>;
}

/** Role-based access for a single admin section. */
export function RequirePermission({ permission, children }: { permission: Permission; children: ReactNode }) {
  const { can } = useAuth();
  if (!can(permission)) return <AccessDenied />;
  return <>{children}</>;
}

export function AccessDenied({ fullPage = false }: { fullPage?: boolean }) {
  const { t } = useI18n();
  return (
    <div className={fullPage ? 'flex min-h-screen items-center justify-center bg-cream p-6' : 'py-16'}>
      <div className="mx-auto max-w-md rounded-3xl border border-line bg-white p-10 text-center shadow-soft">
        <span className="mx-auto mb-5 flex size-14 items-center justify-center rounded-full bg-orange-50 text-orange-700">
          <ShieldAlert className="size-7" aria-hidden />
        </span>
        <h1 className="font-display text-3xl font-semibold text-forest">{t('auth.accessDenied')}</h1>
        <p className="mt-3 text-sm leading-relaxed text-muted">{t('auth.accessDeniedText')}</p>
        <ButtonLink to="/" variant="primary" className="mt-6">
          {t('common.backToStore')}
        </ButtonLink>
      </div>
    </div>
  );
}
