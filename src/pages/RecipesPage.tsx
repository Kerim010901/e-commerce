import { Link } from 'react-router-dom';
import { Clock, Users } from 'lucide-react';
import { useI18n } from '@/i18n';
import { useTitle } from '@/hooks';
import { recipes } from '@/data/recipes';
import { PageHeader } from '@/components/ui/Display';
import { cn } from '@/utils/misc';

export default function RecipesPage() {
  const { t, l } = useI18n();
  useTitle(t('nav.recipes'));
  return (
    <>
      <PageHeader crumbs={[{ label: t('nav.recipes') }]} eyebrow={t('home.recipes.eyebrow')} title={t('recipes.title')} text={t('recipes.text')} />
      <div className="container-page grid gap-x-6 gap-y-14 py-14 sm:grid-cols-2 lg:grid-cols-3 lg:py-20">
        {recipes.map((r, i) => (
          <Link key={r.id} to={`/recipes/${r.slug}`} className={cn('group block', i % 3 === 1 && 'lg:mt-14')}>
            <div className="overflow-hidden rounded-[28px]">
              <img src={r.image} alt="" loading="lazy" className="img-zoom aspect-[4/3] w-full object-cover" />
            </div>
            <div className="mt-5 flex flex-wrap items-center gap-4 text-[12.5px] font-semibold text-muted">
              <span className="inline-flex items-center gap-1.5"><Clock className="size-3.5" />{t('recipes.minutes', { count: r.minutes })}</span>
              <span className="inline-flex items-center gap-1.5"><Users className="size-3.5" />{t('recipes.servings', { count: r.servings })}</span>
              <span className="rounded-full bg-sage-100 px-2.5 py-0.5 text-sage-700">{t(`recipes.difficulty.${r.difficulty}`)}</span>
            </div>
            <h2 className="mt-2 font-display text-[30px] font-semibold leading-tight text-forest group-hover:underline group-hover:decoration-1 group-hover:underline-offset-8">{l(r.title)}</h2>
            <p className="mt-2 text-[14.5px] leading-relaxed text-muted">{l(r.summary)}</p>
          </Link>
        ))}
      </div>
    </>
  );
}
