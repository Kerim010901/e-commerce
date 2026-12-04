import { useState, type FormEvent, type ReactNode } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { Eye, EyeOff, Gift, Leaf, Truck } from 'lucide-react';
import { useI18n } from '@/i18n';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { useData } from '@/context/DataContext';
import { useTitle } from '@/hooks';
import { ApiError } from '@/services/http';
import { hasErrors, rules, validate, type Errors } from '@/utils/validation';
import { Button } from '@/components/ui/Button';
import { Checkbox, Input } from '@/components/ui/Form';

function AuthShell({ title, subtitle, children, footer }: { title: string; subtitle: string; children: ReactNode; footer: ReactNode }) {
  const { t } = useI18n();
  const db = useData();
  return (
    <div className="container-page grid gap-8 py-10 lg:grid-cols-2 lg:py-14">
      <div className="relative isolate hidden overflow-hidden rounded-[32px] text-cream lg:block">
        <img src="images/editorial/breakfast-table.webp" alt="" className="absolute inset-0 -z-10 size-full object-cover" />
        <span className="absolute inset-0 -z-10 bg-gradient-to-t from-forest-950/90 via-forest-950/40 to-transparent" />
        <div className="flex h-full flex-col justify-end p-12">
          <p className="font-display text-[44px] font-semibold leading-[1]">{t('brand.tagline')}</p>
          <ul className="mt-8 space-y-3 text-[15px] text-cream/85">
            <li className="flex items-center gap-3"><Gift className="size-5 text-orange" />{t('auth.perk1', { points: db.settings.loyalty.welcomeBonus })}</li>
            <li className="flex items-center gap-3"><Truck className="size-5 text-orange" />{t('auth.perk2')}</li>
            <li className="flex items-center gap-3"><Leaf className="size-5 text-orange" />{t('auth.perk3')}</li>
          </ul>
        </div>
      </div>
      <div className="flex items-center justify-center">
        <div className="w-full max-w-md rounded-[32px] bg-white p-7 sm:p-10">
          <h1 className="font-display text-[42px] font-semibold leading-none text-forest">{title}</h1>
          <p className="mt-3 text-[15px] text-muted">{subtitle}</p>
          <div className="mt-8">{children}</div>
          <div className="mt-8 border-t border-line pt-6 text-center text-[14px] text-muted">{footer}</div>
        </div>
      </div>
    </div>
  );
}

function PasswordInput(props: { label: string; value: string; onChange: (v: string) => void; error?: Errors<Record<string, string>>[string]; autoComplete: string }) {
  const { t } = useI18n();
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <Input label={props.label} type={show ? 'text' : 'password'} value={props.value} onChange={(e) => props.onChange(e.target.value)} error={props.error} autoComplete={props.autoComplete} required className="pr-12" />
      <button type="button" onClick={() => setShow((s) => !s)} className="absolute right-3 top-[34px] rounded-full p-1.5 text-muted hover:text-forest" aria-label={show ? t('auth.hidePassword') : t('auth.showPassword')}>
        {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
      </button>
    </div>
  );
}

export function LoginPage() {
  const { t, tx } = useI18n();
  const { user, login } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const next = params.get('next');
  useTitle(t('auth.login'));
  const [form, setForm] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState<Errors<typeof form>>({});
  const [formError, setFormError] = useState('');
  const [busy, setBusy] = useState(false);
  if (user) return <Navigate to={next ?? (user.role === 'customer' ? '/account' : '/admin')} replace />;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const errs = validate(form, { email: [rules.required, rules.email], password: [rules.required] });
    setErrors(errs);
    setFormError('');
    if (hasErrors(errs)) return;
    setBusy(true);
    try {
      const u = await login(form.email, form.password);
      toast.success(t('toast.welcomeBack', { name: u.name.split(' ')[0] }));
      navigate(next ?? (u.role === 'customer' ? '/account' : '/admin'), { replace: true });
    } catch (err) {
      setFormError(tx(err instanceof ApiError ? err.key : 'errors.generic'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell title={t('auth.login')} subtitle={t('auth.loginSubtitle')} footer={<>{t('auth.noAccount')} <Link to={`/register${next ? `?next=${encodeURIComponent(next)}` : ''}`} className="font-semibold text-forest underline">{t('auth.register')}</Link></>}>
      <form onSubmit={submit} noValidate className="space-y-4">
        {formError && <p role="alert" className="rounded-2xl bg-danger/10 px-4 py-3 text-[13.5px] font-semibold text-danger">{formError}</p>}
        <Input label={t('common.email')} type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} error={errors.email} autoComplete="email" required />
        <PasswordInput label={t('auth.password')} value={form.password} onChange={(v) => setForm({ ...form, password: v })} error={errors.password} autoComplete="current-password" />
        <Button type="submit" size="lg" className="w-full" loading={busy}>{t('auth.login')}</Button>
      </form>
    </AuthShell>
  );
}

export function RegisterPage() {
  const { t, tx } = useI18n();
  const { user, register } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const next = params.get('next');
  useTitle(t('auth.register'));
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '', confirm: '' });
  const [optIn, setOptIn] = useState(true);
  const [terms, setTerms] = useState(false);
  const [errors, setErrors] = useState<Errors<typeof form>>({});
  const [formError, setFormError] = useState('');
  const [busy, setBusy] = useState(false);
  if (user) return <Navigate to={next ?? '/account'} replace />;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const errs = validate(form, {
      name: [rules.required, rules.minLength(2)],
      email: [rules.required, rules.email],
      phone: [rules.required, rules.phone],
      password: [rules.required, rules.minLength(6)],
      confirm: [rules.required, rules.matches('password')],
    });
    setErrors(errs);
    setFormError(!terms ? t('auth.acceptTerms') : '');
    if (hasErrors(errs) || !terms) return;
    setBusy(true);
    try {
      await register({ name: form.name, email: form.email, phone: form.phone, password: form.password, marketingOptIn: optIn });
      toast.success(t('toast.registered'));
      navigate(next ?? '/account', { replace: true });
    } catch (err) {
      setFormError(tx(err instanceof ApiError ? err.key : 'errors.generic'));
    } finally {
      setBusy(false);
    }
  };
  const set = (k: keyof typeof form) => (v: string) => setForm((f) => ({ ...f, [k]: v }));

  return (
    <AuthShell title={t('auth.register')} subtitle={t('auth.registerSubtitle')} footer={<>{t('auth.haveAccount')} <Link to={`/login${next ? `?next=${encodeURIComponent(next)}` : ''}`} className="font-semibold text-forest underline">{t('auth.login')}</Link></>}>
      <form onSubmit={submit} noValidate className="space-y-4">
        {formError && <p role="alert" className="rounded-2xl bg-danger/10 px-4 py-3 text-[13.5px] font-semibold text-danger">{formError}</p>}
        <Input label={t('common.fullName')} value={form.name} onChange={(e) => set('name')(e.target.value)} error={errors.name} autoComplete="name" required />
        <Input label={t('common.email')} type="email" value={form.email} onChange={(e) => set('email')(e.target.value)} error={errors.email} autoComplete="email" required />
        <Input label={t('common.phone')} type="tel" value={form.phone} onChange={(e) => set('phone')(e.target.value)} error={errors.phone} placeholder="+993 6X XX-XX-XX" autoComplete="tel" required />
        <PasswordInput label={t('auth.password')} value={form.password} onChange={set('password')} error={errors.password} autoComplete="new-password" />
        <PasswordInput label={t('auth.confirmPassword')} value={form.confirm} onChange={set('confirm')} error={errors.confirm} autoComplete="new-password" />
        <Checkbox checked={optIn} onChange={(e) => setOptIn(e.target.checked)} label={t('auth.optIn')} />
        <Checkbox checked={terms} onChange={(e) => setTerms(e.target.checked)} label={t('auth.terms')} />
        <Button type="submit" size="lg" className="w-full" loading={busy}>{t('auth.createAccount')}</Button>
      </form>
    </AuthShell>
  );
}
