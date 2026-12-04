import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Check, Clock, ShoppingBag, Users } from 'lucide-react';
import { useI18n } from '@/i18n';
import { useCart } from '@/context/CartContext';
import { useToast } from '@/context/ToastContext';
import { useCatalog } from '@/hooks/useCatalog';
import { useTitle } from '@/hooks';
import { recipes } from '@/data/recipes';
import { finalPrice, substitutesFor } from '@/features/catalog';
import { round2 } from '@/utils/format';
import { cn } from '@/utils/misc';
import { Breadcrumbs } from '@/components/ui/Display';
import { Button } from '@/components/ui/Button';
import NotFoundPage from './NotFoundPage';

export default function RecipePage() {
  const { slug } = useParams();
  const { t, l, money, unit } = useI18n();
  const cart = useCart();
  const toast = useToast();
  const { productById, active } = useCatalog();
  const recipe = recipes.find((r) => r.slug === slug);
  const [selected, setSelected] = useState<Set<string>>(() => new Set(recipe?.ingredients.map((i) => i.productId)));
  useTitle(recipe ? l(recipe.title) : undefined);

  const rows = useMemo(
    () =>
      (recipe?.ingredients ?? []).map((ing) => {
        const product = productById.get(ing.productId)!;
        const available = !!product && product.status === 'active' && product.stock >= ing.quantity;
        const substitute = product && !available ? substitutesFor(product, active, 1)[0] : undefined;
        return { ing, product, available, substitute };
      }),
    [recipe, productById, active],
  );
  if (!recipe) return <NotFoundPage />;

  const chosen = rows.filter((r) => r.available && selected.has(r.ing.productId));
  const total = round2(chosen.reduce((s, r) => s + finalPrice(r.product) * r.ing.quantity, 0));

  const addAll = () => {
    let added = 0;
    for (const r of chosen) added += cart.add(r.product.id, r.ing.quantity) > 0 ? 1 : 0;
    const skipped = rows.filter((r) => !r.available).length;
    if (added > 0) toast.success(t('recipes.addedAll', { count: added }), { label: t('cart.view'), onClick: cart.openDrawer });
    else toast.info(t('recipes.nothingAdded'));
    if (skipped > 0) toast.info(t('recipes.skipped', { count: skipped }));
  };
  const toggle = (id: string) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  return (
    <article className="pb-24">
      <div className="container-page pt-6">
        <Breadcrumbs items={[{ label: t('nav.recipes'), to: '/recipes' }, { label: l(recipe.title) }]} />
      </div>
      <header className="container-page mt-6 grid gap-8 lg:grid-cols-2 lg:items-end">
        <div>
          <p className="eyebrow text-sage-700">{t('home.recipes.eyebrow')}</p>
          <h1 className="mt-4 font-display text-[48px] font-semibold leading-[0.98] text-forest sm:text-[64px]">{l(recipe.title)}</h1>
          <p className="mt-5 max-w-xl text-[16px] leading-relaxed text-muted">{l(recipe.summary)}</p>
          <div className="mt-6 flex flex-wrap gap-3 text-[13.5px] font-semibold">
            <span className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-2"><Clock className="size-4 text-sage-700" />{t('recipes.minutes', { count: recipe.minutes })}</span>
            <span className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-2"><Users className="size-4 text-sage-700" />{t('recipes.servings', { count: recipe.servings })}</span>
            <span className="inline-flex items-center rounded-full bg-sage-100 px-4 py-2 text-sage-700">{t(`recipes.difficulty.${recipe.difficulty}`)}</span>
          </div>
        </div>
        <img src={recipe.image} alt={l(recipe.title)} className="aspect-[4/3] w-full rounded-[32px] object-cover" />
      </header>

      <div className="container-page mt-16 grid gap-12 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <section className="lg:sticky lg:top-36 lg:self-start">
          <div className="rounded-[28px] bg-white p-6 sm:p-8">
            <h2 className="font-display text-[32px] font-semibold text-forest">{t('recipes.ingredients')}</h2>
            <ul className="mt-5 divide-y divide-line">
              {rows.map(({ ing, product, available, substitute }) => (
                <li key={ing.productId} className="py-3.5">
                  <label className={cn('flex items-center gap-3.5', available ? 'cursor-pointer' : 'opacity-60')}>
                    <input type="checkbox" className="size-[18px] accent-forest" checked={available && selected.has(ing.productId)} disabled={!available} onChange={() => toggle(ing.productId)} />
                    <img src={product.images[0]} alt="" className="size-12 rounded-xl object-cover" loading="lazy" />
                    <span className="min-w-0 flex-1">
                      <span className="block text-[14.5px] font-semibold">{l(product.name)}</span>
                      <span className="text-[12.5px] text-muted">{l(ing.note)} · {t('recipes.buy', { qty: ing.quantity, unit: unit(product.unit, product.unitSize) })}</span>
                    </span>
                    <span className="text-[14px] font-bold text-forest">{available ? money(finalPrice(product) * ing.quantity) : t('stock.out')}</span>
                  </label>
                  {!available && substitute && (
                    <p className="ml-8 mt-2 text-[12.5px] text-muted">
                      {t('recipes.tryInstead')}{' '}
                      <Link to={`/product/${substitute.slug}`} className="font-semibold text-forest underline">{l(substitute.name)}</Link>
                    </p>
                  )}
                </li>
              ))}
            </ul>
            <div className="mt-4 rounded-2xl bg-sand p-4">
              <p className="text-[12.5px] font-semibold text-muted">{t('recipes.pantry')}</p>
              <p className="mt-1 text-[14px]">{recipe.pantry.map((p) => l(p)).join(' · ')}</p>
            </div>
            <Button size="lg" className="mt-6 w-full" onClick={addAll} disabled={chosen.length === 0} icon={<ShoppingBag className="size-[18px]" />}>
              {t('recipes.addAll', { count: chosen.length })} · {money(total)}
            </Button>
          </div>
        </section>
        <section>
          <h2 className="font-display text-[32px] font-semibold text-forest">{t('recipes.method')}</h2>
          <ol className="mt-6 space-y-6">
            {recipe.steps.map((s, i) => (
              <li key={i} className="flex gap-5">
                <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-forest font-display text-[20px] font-semibold text-cream">{i + 1}</span>
                <p className="pt-2 text-[16px] leading-relaxed text-charcoal">{l(s)}</p>
              </li>
            ))}
          </ol>
          <p className="mt-10 flex items-center gap-2 rounded-2xl bg-sage-50 p-5 text-[14px] text-sage-700"><Check className="size-5" /> {t('recipes.enjoy')}</p>
        </section>
      </div>
    </article>
  );
}
