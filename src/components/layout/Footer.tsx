import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Clock, Leaf, Mail, MapPin, Phone } from 'lucide-react';
import { useI18n, type TKey } from '@/i18n';
import { useData } from '@/context/DataContext';
import { useToast } from '@/context/ToastContext';
import { useCatalog } from '@/hooks/useCatalog';
import { contentService } from '@/services/admin.service';
import { isEmail } from '@/utils/validation';
import Logo from './Logo';
import { LanguageSwitcher } from './HeaderParts';

export function NewsletterSection() {
  const { t } = useI18n();
  const toast = useToast();
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return setError(t('validation.required'));
    if (!isEmail(email)) return setError(t('validation.email'));
    setError('');
    setBusy(true);
    const res = await contentService.subscribe(email);
    setBusy(false);
    setEmail('');
    if (res === 'exists') toast.info(t('newsletter.already'));
    else toast.success(t('newsletter.success'));
  };

  return (
    <section className="relative overflow-hidden bg-sage text-forest-950">
      <Leaf className="pointer-events-none absolute -right-16 -top-10 size-[420px] rotate-[-20deg] text-forest/[0.07]" strokeWidth={0.6} aria-hidden />
      <div className="container-page relative grid gap-10 py-20 lg:grid-cols-2 lg:items-center lg:py-24">
        <div>
          <p className="eyebrow text-forest/70">{t('newsletter.eyebrow')}</p>
          <h2 className="mt-3 font-display text-[42px] font-semibold leading-[1] sm:text-[56px]">{t('newsletter.title')}</h2>
          <p className="mt-5 max-w-lg text-[15.5px] leading-relaxed text-forest-950/80">{t('newsletter.text')}</p>
        </div>
        <form onSubmit={submit} noValidate className="w-full max-w-xl lg:justify-self-end">
          <label htmlFor="newsletter-email" className="sr-only">{t('common.email')}</label>
          <div className="flex flex-col gap-3 rounded-[28px] bg-cream p-2 shadow-soft sm:flex-row">
            <input
              id="newsletter-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={t('newsletter.placeholder')}
              aria-invalid={!!error}
              aria-describedby={error ? 'newsletter-error' : undefined}
              className="h-12 flex-1 rounded-full bg-transparent px-5 text-[15px] outline-none placeholder:text-muted"
            />
            <button type="submit" disabled={busy} className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-forest px-7 text-sm font-semibold text-cream hover:bg-forest-800 disabled:opacity-60">
              {t('newsletter.subscribe')} <ArrowRight className="size-4" />
            </button>
          </div>
          {error ? (
            <p id="newsletter-error" role="alert" className="mt-3 pl-4 text-[13px] font-semibold text-danger">{error}</p>
          ) : (
            <p className="mt-3 pl-4 text-[12.5px] text-forest-950/70">{t('newsletter.consent')}</p>
          )}
        </form>
      </div>
    </section>
  );
}

export default function Footer() {
  const { t, l } = useI18n();
  const db = useData();
  const { categories } = useCatalog();
  const year = new Date().getFullYear();
  const col = (title: string, links: { to: string; label: string }[]) => (
    <div>
      <h3 className="eyebrow mb-5 text-sage-200">{title}</h3>
      <ul className="space-y-3 text-[14px]">
        {links.map((x) => (
          <li key={x.to + x.label}>
            <Link to={x.to} className="link-underline text-cream/75 hover:text-cream">{x.label}</Link>
          </li>
        ))}
      </ul>
    </div>
  );
  const help: { to: string; key: TKey }[] = [
    { to: '/faq', key: 'nav.help' },
    { to: '/track', key: 'nav.track' },
    { to: '/contact', key: 'nav.contact' },
    { to: '/account/orders', key: 'account.orders' },
    { to: '/account/loyalty', key: 'loyalty.title' },
  ];
  const company: { to: string; key: TKey }[] = [
    { to: '/about', key: 'nav.about' },
    { to: '/recipes', key: 'nav.recipes' },
    { to: '/seasonal', key: 'nav.seasonal' },
    { to: '/offers', key: 'nav.offers' },
    { to: '/admin', key: 'footer.staffPortal' },
  ];

  return (
    <footer className="bg-forest-950 text-cream">
      <div className="container-page py-16 lg:py-20">
        <div className="grid gap-12 lg:grid-cols-[1.3fr_2fr]">
          <div className="max-w-sm">
            <Logo light />
            <p className="mt-6 font-display text-[30px] font-medium italic leading-tight text-cream/90">{t('brand.tagline')}</p>
            <p className="mt-4 text-[14px] leading-relaxed text-cream/65">{t('footer.about')}</p>
            <ul className="mt-7 space-y-3 text-[14px] text-cream/80">
              <li className="flex gap-3"><MapPin className="mt-0.5 size-4 shrink-0 text-orange" />{l(db.settings.address)}</li>
              <li className="flex gap-3"><Phone className="mt-0.5 size-4 shrink-0 text-orange" /><a href={`tel:${db.settings.phone.replace(/[^\d+]/g, '')}`} className="hover:text-cream">{db.settings.phone}</a></li>
              <li className="flex gap-3"><Mail className="mt-0.5 size-4 shrink-0 text-orange" /><a href={`mailto:${db.settings.email}`} className="hover:text-cream">{db.settings.email}</a></li>
              <li className="flex gap-3"><Clock className="mt-0.5 size-4 shrink-0 text-orange" />{l(db.settings.workingHours)}</li>
            </ul>
          </div>
          <div className="grid grid-cols-2 gap-10 sm:grid-cols-3">
            {col(t('nav.categories'), categories.slice(0, 7).map((c) => ({ to: `/category/${c.slug}`, label: l(c.name) })))}
            {col(t('footer.help'), help.map((x) => ({ to: x.to, label: t(x.key) })))}
            {col(t('footer.company'), company.map((x) => ({ to: x.to, label: t(x.key) })))}
          </div>
        </div>
      </div>
      <div className="border-t border-cream/10">
        <div className="container-page flex flex-col items-start justify-between gap-4 py-6 text-[12.5px] text-cream/55 md:flex-row md:items-center">
          <p>© {year} FRESORA. {t('footer.rights')}</p>
          <div className="flex flex-wrap items-center gap-4">
            <span>{t('footer.payments')}</span>
            <LanguageSwitcher tone="light" />
          </div>
        </div>
      </div>
    </footer>
  );
}
