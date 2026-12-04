import { useEffect, useRef, useState, type RefObject } from 'react';

/** Sets the browser tab title, e.g. `Cart — FRESORA`. */
export function useTitle(title: string | undefined): void {
  useEffect(() => {
    document.title = title ? `${title} — FRESORA` : 'FRESORA — Fresh Food. Better Living.';
  }, [title]);
}

/** Calls `handler` on pointer-down outside `ref` (used by dropdowns and popovers). */
export function useClickOutside<T extends HTMLElement>(ref: RefObject<T | null>, handler: () => void, active = true): void {
  const saved = useRef(handler);
  saved.current = handler;
  useEffect(() => {
    if (!active) return;
    const onDown = (e: PointerEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) saved.current();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') saved.current();
    };
    document.addEventListener('pointerdown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [ref, active]);
}

export function useDebounced<T>(value: T, delay = 200): T {
  const [v, setV] = useState(value);
  useEffect(() => {
    const id = window.setTimeout(() => setV(value), delay);
    return () => window.clearTimeout(id);
  }, [value, delay]);
  return v;
}

/** Locks page scroll while a modal/drawer is open. */
export function useScrollLock(active: boolean): void {
  useEffect(() => {
    if (!active) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [active]);
}

/** Re-renders periodically so time-dependent UI (delivery slots) stays current. */
export function useNow(intervalMs = 60_000): Date {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), intervalMs);
    return () => window.clearInterval(id);
  }, [intervalMs]);
  return now;
}
