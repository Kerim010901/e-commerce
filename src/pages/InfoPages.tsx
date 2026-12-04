import { useMemo, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Clock, Leaf, Mail, MapPin, MessageCircle, Minus, Phone, Plus, Recycle, Search, Sprout, Truck, Users } from 'lucide-react';
import { useI18n } from '@/i18n';
import { useData } from '@/context/DataContext';
import { useToast } from '@/context/ToastContext';
import { useAuth } from '@/context/AuthContext';
import { useTitle } from '@/hooks';
import { faqGroups } from '@/data/faq';
import { normalize } from '@/features/catalog';
import { contentService } from '@/services/admin.service';
import { hasErrors, rules, validate, type Errors } from '@/utils/validation';
import { cn } from '@/utils/misc';
import { PageHeader } from '@/components/ui/Display';
import { Button, ButtonLink } from '@/components/ui/Button';
import { Input, Select, Textarea } from '@/components/ui/Form';

export function AboutPage() {
  const { t } = useI18n();
  useTitle(t('nav.about'));
  const values = [
    { icon: Leaf, title: t('about.value1'), text: t('about.value1Text') },
    { icon: Users, title: t('about.value2'), text: t('about.value2Text') },
    { icon: Truck, title: t('about.value3'), text: t('about.value3Text') },
    { icon: Recycle, title: t('about.value4'), text: t('about.value4Text') },
  ];
  return (
    <>
      <section className="container-page pt-6">
        <div className="relative isolate overflow-hidden rounded-[32px] text-cream">
          <img src="images/editorial/farm-field.webp" alt="" className="absolute inset-0 -z-10 size-full object-cover" />
          <span className="absolute inset-0 -z-10 bg-gradient-to-r from-forest-950/85 to-forest-950/20" />
          <div className="max-w-2xl p-8 py-20 sm:p-14 lg:py-28">
            <p className="eyebrow text-orange">{t('about.eyebrow')}</p>
            <h1 className="mt-4 font-display text-[50px] font-semibold leading-[0.95] sm:text-[72px]">{t('about.title')}</h1>
            <p className="mt-6 text-[16.5px] leading-relaxed text-cream/85">{t('about.lead')}</p>
          </div>
        </div>
      </section>
      <section className="container-page grid gap-12 py-20 lg:grid-cols-2 lg:py-28">
        <div>
          <p className="eyebrow text-sage-700">{t('home.story.eyebrow')}</p>
          <h2 className="mt-4 font-display text-[42px] font-semibold leading-[1] text-forest">{t('about.storyTitle')}</h2>
        </div>
        <div className="space-y-5 text-[16px] leading-relaxed text-muted">
          <p>{t('about.story1')}</p>
          <p>{t('about.story2')}</p>
          <p>{t('about.story3')}</p>
        </div>
      </section>
      <section className="bg-forest py-20 text-cream lg:py-28">
        <div className="container-page">
          <h2 className="max-w-2xl font-display text-[42px] font-semibold leading-[1] sm:text-[52px]">{t('about.valuesTitle')}</h2>
          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {values.map(({ icon: Icon, title, text }) => (
              <div key={title} className="rounded-[26px] bg-forest-800 p-7">
                <Icon className="size-7 text-orange" />
                <h3 className="mt-6 font-display text-[26px] font-semibold">{title}</h3>
                <p className="mt-3 text-[14.5px] leading-relaxed text-cream/70">{text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
      <section className="container-page grid items-center gap-12 py-20 lg:grid-cols-2 lg:py-28">
        <img src="images/editorial/grocery-bags.webp" alt="" loading="lazy" className="aspect-[4/3] w-full rounded-[32px] object-cover" />
        <div>
          <dl className="grid grid-cols-2 gap-8">
            {[['120+', t('about.stat1')], ['72', t('about.stat2')], ['18 000+', t('about.stat3')], ['4', t('about.stat4')]].map(([n, l]) => (
              <div key={l} className="border-t border-line pt-5">
                <dt className="sr-only">{l}</dt>
                <dd className="font-display text-[52px] font-semibold leading-none text-forest">{n}</dd>
                <dd className="mt-2 text-[14px] text-muted">{l}</dd>
              </div>
            ))}
          </dl>
          <div className="mt-10 flex flex-wrap gap-3">
            <ButtonLink to="/shop">{t('home.hero.cta')}</ButtonLink>
            <ButtonLink to="/contact" variant="outline">{t('nav.contact')}</ButtonLink>
          </div>
        </div>
      </section>
    </>
  );
}

export function ContactPage() {
  const { t, l } = useI18n();
  const db = useData();
  const toast = useToast();
  const { user } = useAuth();
  useTitle(t('nav.contact'));
  const empty = { name: user?.name ?? '', email: user?.email ?? '', phone: user?.phone ?? '', subject: 'order', message: '' };
  const [form, setForm] = useState(empty);
  const [errors, setErrors] = useState<Errors<typeof form>>({});
  const [busy, setBusy] = useState(false);
  const subjects = ['order', 'delivery', 'quality', 'partnership', 'other'] as const;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const errs = validate(form, { name: [rules.required], email: [rules.required, rules.email], phone: [rules.phone], message: [rules.required, rules.minLength(10)] });
    setErrors(errs);
    if (hasErrors(errs)) return;
    setBusy(true);
    await contentService.sendMessage({ name: form.name.trim(), email: form.email.trim(), phone: form.phone.trim() || undefined, subject: t(`contact.subjects.${form.subject as (typeof subjects)[number]}`), message: form.message.trim() });
    setBusy(false);
    setForm({ ...empty, message: '' });
    toast.success(t('contact.sent'));
  };
  const cards = [
    { icon: Phone, title: t('common.phone'), value: db.settings.phone, href: `tel:${db.settings.phone.replace(/[^\d+]/g, '')}` },
    { icon: Mail, title: t('common.email'), value: db.settings.email, href: `mailto:${db.settings.email}` },
    { icon: MapPin, title: t('contact.address'), value: l(db.settings.address) },
    { icon: Clock, title: t('contact.hours'), value: l(db.settings.workingHours) },
  ];
  return (
    <>
      <PageHeader crumbs={[{ label: t('nav.contact') }]} eyebrow={t('contact.eyebrow')} title={t('contact.title')} text={t('contact.text')} />
      <div className="container-page grid gap-10 py-12 lg:grid-cols-[1fr_1.2fr] lg:py-16">
        <div className="space-y-4">
          {cards.map(({ icon: Icon, title, value, href }) => (
            <div key={title} className="flex items-start gap-4 rounded-[24px] bg-white p-6">
              <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-sage-100 text-sage-700"><Icon className="size-5" /></span>
              <div>
                <p className="text-[13px] text-muted">{title}</p>
                {href ? <a href={href} className="text-[17px] font-semibold text-forest hover:underline">{value}</a> : <p className="text-[17px] font-semibold text-forest">{value}</p>}
              </div>
            </div>
          ))}
          <div className="rounded-[24px] bg-orange-50 p-6 text-[14px] text-muted">
            <p className="font-semibold text-forest">{t('contact.faqTitle')}</p>
            <p className="mt-1">{t('contact.faqText')}</p>
            <Link to="/faq" className="mt-3 inline-block font-semibold text-forest underline">{t('nav.help')}</Link>
          </div>
        </div>
        <form onSubmit={submit} noValidate className="space-y-4 rounded-[28px] bg-white p-6 sm:p-8">
          <h2 className="flex items-center gap-3 font-display text-[30px] font-semibold text-forest"><MessageCircle className="size-6 text-sage-700" />{t('contact.formTitle')}</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <Input label={t('common.fullName')} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} error={errors.name} required />
            <Input label={t('common.email')} type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} error={errors.email} required />
            <Input label={t('common.phone')} type="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} error={errors.phone} />
            <Select label={t('contact.subject')} value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} options={subjects.map((s) => ({ value: s, label: t(`contact.subjects.${s}`) }))} />
          </div>
          <Textarea label={t('contact.message')} rows={6} value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} error={errors.message} required />
          <Button type="submit" size="lg" loading={busy}>{t('contact.send')}</Button>
        </form>
      </div>
    </>
  );
}

export function FaqPage() {
  const { t, l } = useI18n();
  useTitle(t('nav.help'));
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState<string | null>('delivery-0');
  const groups = useMemo(() => {
    const q = normalize(query);
    return faqGroups
      .map((g) => ({ ...g, items: g.items.map((it, i) => ({ ...it, key: `${g.id}-${i}` })).filter((it) => !q || normalize(l(it.q)).includes(q) || normalize(l(it.a)).includes(q)) }))
      .filter((g) => g.items.length);
  }, [query, l]);
  return (
    <>
      <PageHeader crumbs={[{ label: t('nav.help') }]} eyebrow={t('faq.eyebrow')} title={t('faq.title')} text={t('faq.text')}>
        <div className="relative w-full md:w-80">
          <Search className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted" />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t('faq.search')} aria-label={t('faq.search')} className="h-12 w-full rounded-full border border-line bg-white pl-11 pr-4 text-[14.5px] outline-none focus:border-forest" />
        </div>
      </PageHeader>
      <div className="container-page grid gap-10 py-12 lg:grid-cols-[240px_1fr] lg:py-16">
        <nav className="hidden lg:block" aria-label={t('faq.title')}>
          <ul className="sticky top-36 space-y-1">
            {faqGroups.map((g) => (
              <li key={g.id}><a href="#/faq" onClick={(e) => { e.preventDefault(); document.getElementById(`faq-${g.id}`)?.scrollIntoView({ behavior: 'smooth' }); }} className="block rounded-full px-4 py-2 text-[14px] font-semibold text-charcoal hover:bg-white">{l(g.title)}</a></li>
            ))}
          </ul>
        </nav>
        <div className="space-y-12">
          {groups.length === 0 && <p className="rounded-[24px] border border-dashed border-line p-10 text-center text-muted">{t('faq.noResults')}</p>}
          {groups.map((g) => (
            <section key={g.id} id={`faq-${g.id}`} className="scroll-mt-40">
              <h2 className="font-display text-[32px] font-semibold text-forest">{l(g.title)}</h2>
              <div className="mt-5 divide-y divide-line overflow-hidden rounded-[24px] bg-white">
                {g.items.map((it) => {
                  const isOpen = open === it.key || !!query;
                  return (
                    <div key={it.key}>
                      <button type="button" onClick={() => setOpen(isOpen && !query ? null : it.key)} aria-expanded={isOpen} className="flex w-full items-center justify-between gap-4 px-6 py-5 text-left text-[16px] font-semibold text-charcoal hover:bg-sand/40">
                        {l(it.q)}
                        <span className={cn('flex size-8 shrink-0 items-center justify-center rounded-full', isOpen ? 'bg-forest text-cream' : 'bg-sand text-forest')}>{isOpen ? <Minus className="size-4" /> : <Plus className="size-4" />}</span>
                      </button>
                      {isOpen && <p className="px-6 pb-6 text-[15px] leading-relaxed text-muted">{l(it.a)}</p>}
                    </div>
                  );
                })}
              </div>
            </section>
          ))}
          <div className="flex flex-col items-start gap-4 rounded-[28px] bg-forest p-8 text-cream sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-4"><Sprout className="size-8 text-orange" /><p className="font-display text-[26px] font-semibold">{t('faq.stillQuestions')}</p></div>
            <ButtonLink to="/contact" variant="light">{t('nav.contact')}</ButtonLink>
          </div>
        </div>
      </div>
    </>
  );
}
