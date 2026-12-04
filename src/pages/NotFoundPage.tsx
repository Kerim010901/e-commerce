import { useI18n } from '@/i18n';
import { useTitle } from '@/hooks';
import { ButtonLink } from '@/components/ui/Button';

export default function NotFoundPage() {
  const { t } = useI18n();
  useTitle(t('notFound.title'));
  return (
    <section className="container-page grid items-center gap-10 py-16 lg:grid-cols-2 lg:py-24">
      <div>
        <p className="eyebrow text-sage-700">404</p>
        <h1 className="mt-4 font-display text-[52px] font-semibold leading-[0.95] text-forest sm:text-[72px]">{t('notFound.title')}</h1>
        <p className="mt-5 max-w-md text-[16px] leading-relaxed text-muted">{t('notFound.text')}</p>
        <div className="mt-8 flex flex-wrap gap-3">
          <ButtonLink to="/">{t('nav.home')}</ButtonLink>
          <ButtonLink to="/shop" variant="outline">{t('nav.shop')}</ButtonLink>
        </div>
      </div>
      <img src="images/editorial/single-apple.webp" alt="" className="mx-auto aspect-[4/5] w-full max-w-md rounded-[32px] object-cover" />
    </section>
  );
}
