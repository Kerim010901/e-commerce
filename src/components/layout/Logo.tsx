import { Link } from 'react-router-dom';
import { cn } from '@/utils/misc';

export function LogoMark({ className, light }: { className?: string; light?: boolean }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden>
      <rect width="64" height="64" rx="18" fill={light ? '#F7F5EE' : '#263D30'} />
      <path d="M19 44c0-14 9.5-23.5 27-24-.6 16.4-10.6 25.4-25.4 25.4" fill="#87977A" />
      <path d="M19 45.5c5.2-7.6 11.6-13.2 19.5-17.5" stroke={light ? '#263D30' : '#F7F5EE'} strokeWidth="2.6" fill="none" strokeLinecap="round" />
      <circle cx="46" cy="44" r="4.5" fill="#D99A60" />
    </svg>
  );
}

export default function Logo({ light = false, className, to = '/' }: { light?: boolean; className?: string; to?: string }) {
  return (
    <Link to={to} className={cn('inline-flex shrink-0 items-center gap-2.5', className)} aria-label="FRESORA">
      <LogoMark className="size-9" light={light} />
      <span className={cn('font-display text-[25px] font-semibold leading-none tracking-[0.2em]', light ? 'text-cream' : 'text-forest')}>FRESORA</span>
    </Link>
  );
}
