import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Info, TriangleAlert, X } from 'lucide-react';
import { cn } from '@/utils/misc';

type ToastKind = 'success' | 'error' | 'info';
interface ToastAction {
  label: string;
  to?: string;
  onClick?: () => void;
}
interface Toast {
  id: number;
  kind: ToastKind;
  message: string;
  action?: ToastAction;
}

interface ToastApi {
  success: (message: string, action?: ToastAction) => void;
  error: (message: string, action?: ToastAction) => void;
  info: (message: string, action?: ToastAction) => void;
}

const ToastContext = createContext<ToastApi | null>(null);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const seq = useRef(0);

  const dismiss = useCallback((id: number) => setToasts((list) => list.filter((t) => t.id !== id)), []);

  const push = useCallback(
    (kind: ToastKind, message: string, action?: ToastAction) => {
      const id = ++seq.current;
      setToasts((list) => [...list.slice(-3), { id, kind, message, action }]);
      window.setTimeout(() => dismiss(id), kind === 'error' ? 6000 : 4000);
    },
    [dismiss],
  );

  const api = useMemo<ToastApi>(
    () => ({
      success: (m, a) => push('success', m, a),
      error: (m, a) => push('error', m, a),
      info: (m, a) => push('info', m, a),
    }),
    [push],
  );

  return (
    <ToastContext.Provider value={api}>
      {children}
      <div
        aria-live="polite"
        className="pointer-events-none fixed inset-x-0 bottom-20 z-[80] flex flex-col items-center gap-2 px-4 md:bottom-6 md:items-end md:px-6"
      >
        {toasts.map((t) => {
          const Icon = t.kind === 'success' ? CheckCircle2 : t.kind === 'error' ? TriangleAlert : Info;
          return (
            <div
              key={t.id}
              role="status"
              className={cn(
                'toast-in pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-2xl border px-4 py-3 text-sm shadow-lift',
                t.kind === 'error' ? 'border-danger/20 bg-white text-charcoal' : 'border-line bg-forest text-cream',
              )}
            >
              <Icon className={cn('mt-0.5 size-[18px] shrink-0', t.kind === 'error' ? 'text-danger' : 'text-orange')} aria-hidden />
              <p className="flex-1 leading-snug">{t.message}</p>
              {t.action &&
                (t.action.to ? (
                  <Link to={t.action.to} onClick={() => dismiss(t.id)} className="shrink-0 font-semibold underline underline-offset-4">
                    {t.action.label}
                  </Link>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      t.action?.onClick?.();
                      dismiss(t.id);
                    }}
                    className="shrink-0 font-semibold underline underline-offset-4"
                  >
                    {t.action.label}
                  </button>
                ))}
              <button type="button" onClick={() => dismiss(t.id)} className="shrink-0 opacity-70 hover:opacity-100" aria-label="×">
                <X className="size-4" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast(): ToastApi {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used inside ToastProvider');
  return ctx;
}
