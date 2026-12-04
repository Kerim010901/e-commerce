import type { PointsEntry } from '@/types';

export type TierId = 'green' | 'sage' | 'forest';

export const TIERS: { id: TierId; min: number; bonus: number }[] = [
  { id: 'green', min: 0, bonus: 0 },
  { id: 'sage', min: 1000, bonus: 5 },
  { id: 'forest', min: 3000, bonus: 10 },
];

/** Tier is based on lifetime earned points, not the spendable balance. */
export function tierInfo(entries: PointsEntry[]) {
  const lifetime = entries.filter((e) => e.delta > 0 && e.reason !== 'refund').reduce((s, e) => s + e.delta, 0);
  let index = 0;
  TIERS.forEach((t, i) => {
    if (lifetime >= t.min) index = i;
  });
  const tier = TIERS[index];
  const next = TIERS[index + 1];
  const progress = next ? Math.min(100, Math.round(((lifetime - tier.min) / (next.min - tier.min)) * 100)) : 100;
  return { lifetime, tier, next, progress, toNext: next ? next.min - lifetime : 0 };
}
