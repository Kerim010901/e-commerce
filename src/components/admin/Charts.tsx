import { useId, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { cn } from '@/utils/misc';

/**
 * Lightweight SVG charts drawn from live application data.
 * Single-series, one hue (forest), 2px lines, rounded bar ends, recessive grid, hover tooltips.
 */

const INK = '#263D30';
const GRID = '#E3DED1';
const AXIS = '#686D63';

function niceMax(v: number): number {
  if (v <= 0) return 1;
  const exp = Math.pow(10, Math.floor(Math.log10(v)));
  const n = v / exp;
  const step = n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10;
  return step * exp;
}

interface Point {
  label: string;
  tooltipLabel?: string;
  value: number;
}

export function AreaChart({ data, format, height = 260, ariaLabel }: { data: Point[]; format: (v: number) => string; height?: number; ariaLabel: string }) {
  const id = useId();
  const ref = useRef<HTMLDivElement>(null);
  const [hover, setHover] = useState<number | null>(null);
  const W = 720;
  const H = height;
  const pad = { l: 8, r: 8, t: 16, b: 28 };
  const max = niceMax(Math.max(...data.map((d) => d.value), 0) * 1.1);
  const x = (i: number) => pad.l + (data.length <= 1 ? 0 : (i / (data.length - 1)) * (W - pad.l - pad.r));
  const y = (v: number) => pad.t + (1 - v / max) * (H - pad.t - pad.b);
  const line = data.map((d, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(d.value).toFixed(1)}`).join(' ');
  const area = `${line} L${x(data.length - 1)},${H - pad.b} L${x(0)},${H - pad.b} Z`;
  const ticks = [0, 0.5, 1].map((f) => max * f);
  const labelEvery = Math.ceil(data.length / 7);

  const onMove = (e: ReactPointerEvent) => {
    const rect = ref.current?.getBoundingClientRect();
    if (!rect || !data.length) return;
    const rel = ((e.clientX - rect.left) / rect.width) * W;
    const i = Math.round(((rel - pad.l) / (W - pad.l - pad.r)) * (data.length - 1));
    setHover(Math.max(0, Math.min(data.length - 1, i)));
  };

  return (
    <div ref={ref} className="relative" onPointerMove={onMove} onPointerLeave={() => setHover(null)}>
      <svg viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full" role="img" aria-label={ariaLabel} preserveAspectRatio="none" style={{ height }}>
        <defs>
          <linearGradient id={`g${id}`} x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor={INK} stopOpacity="0.16" />
            <stop offset="100%" stopColor={INK} stopOpacity="0" />
          </linearGradient>
        </defs>
        {ticks.map((tv) => (
          <line key={tv} x1={pad.l} x2={W - pad.r} y1={y(tv)} y2={y(tv)} stroke={GRID} strokeWidth="1" strokeDasharray={tv === 0 ? undefined : '3 4'} vectorEffect="non-scaling-stroke" />
        ))}
        <path d={area} fill={`url(#g${id})`} />
        <path d={line} fill="none" stroke={INK} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
        {hover !== null && <line x1={x(hover)} x2={x(hover)} y1={pad.t} y2={H - pad.b} stroke={AXIS} strokeWidth="1" strokeDasharray="2 3" vectorEffect="non-scaling-stroke" />}
      </svg>
      {hover !== null && (
        <span className="pointer-events-none absolute size-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-forest shadow" style={{ left: `${(x(hover) / W) * 100}%`, top: `${(y(data[hover].value) / H) * 100}%` }} />
      )}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 flex h-6 items-end text-[11px] text-muted">
        {data.map((d, i) => (i % labelEvery === 0 ? <span key={i} className="absolute -translate-x-1/2 whitespace-nowrap" style={{ left: `${(x(i) / W) * 100}%` }}>{d.label}</span> : null))}
      </div>
      <div className="pointer-events-none absolute left-2 top-0 text-[11px] text-muted">{format(max)}</div>
      {hover !== null && (
        <div className="pointer-events-none absolute top-2 z-10 -translate-x-1/2 whitespace-nowrap rounded-xl bg-forest-950 px-3 py-2 text-[12px] text-cream shadow-lift" style={{ left: `${Math.min(85, Math.max(15, (x(hover) / W) * 100))}%` }}>
          <p className="text-cream/65">{data[hover].tooltipLabel ?? data[hover].label}</p>
          <p className="font-bold">{format(data[hover].value)}</p>
        </div>
      )}
    </div>
  );
}

export function BarChart({ data, format, height = 240, ariaLabel }: { data: Point[]; format: (v: number) => string; height?: number; ariaLabel: string }) {
  const [hover, setHover] = useState<number | null>(null);
  const max = niceMax(Math.max(...data.map((d) => d.value), 0) * 1.1);
  return (
    <div className="relative" role="img" aria-label={ariaLabel}>
      <div className="pointer-events-none absolute inset-x-0 top-0 border-t border-dashed border-line" style={{ height }} />
      <div className="flex items-end gap-[2px] sm:gap-2" style={{ height }}>
        {data.map((d, i) => (
          <div key={i} className="relative flex h-full flex-1 items-end justify-center" onPointerEnter={() => setHover(i)} onPointerLeave={() => setHover(null)}>
            <div className={cn('w-full max-w-12 rounded-t-[4px] transition-colors', hover === i ? 'bg-orange' : 'bg-forest')} style={{ height: `${Math.max(d.value > 0 ? 2 : 0, (d.value / max) * 100)}%` }} />
            {hover === i && (
              <div className="pointer-events-none absolute bottom-full z-10 mb-2 whitespace-nowrap rounded-xl bg-forest-950 px-3 py-2 text-[12px] text-cream shadow-lift">
                <p className="text-cream/65">{d.tooltipLabel ?? d.label}</p>
                <p className="font-bold">{format(d.value)}</p>
              </div>
            )}
          </div>
        ))}
      </div>
      <div className="mt-2 flex gap-[2px] border-t border-line pt-2 sm:gap-2">
        {data.map((d, i) => <span key={i} className="flex-1 truncate text-center text-[11px] text-muted">{d.label}</span>)}
      </div>
    </div>
  );
}

/** Ranked horizontal bars with direct labels — used for category and product rankings. */
export function RankBars({ rows, format }: { rows: { label: string; value: number; sub?: string }[]; format: (v: number) => string }) {
  const max = useMemo(() => Math.max(...rows.map((r) => r.value), 1), [rows]);
  return (
    <ul className="space-y-3.5">
      {rows.map((r) => (
        <li key={r.label} title={`${r.label}: ${format(r.value)}`}>
          <div className="flex items-baseline justify-between gap-3 text-[13px]">
            <span className="truncate font-semibold text-charcoal">{r.label}</span>
            <span className="shrink-0 tabular-nums text-muted">{format(r.value)}{r.sub && <span className="ml-1.5 text-[11.5px]">{r.sub}</span>}</span>
          </div>
          <div className="mt-1.5 h-2 rounded-full bg-sand">
            <div className="h-full rounded-full bg-sage-700" style={{ width: `${(r.value / max) * 100}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}
