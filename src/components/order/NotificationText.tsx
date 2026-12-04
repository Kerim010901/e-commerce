import type { AppNotification } from '@/types';
import { useI18n } from '@/i18n';
import { useCatalog } from '@/hooks/useCatalog';

/** Renders a stored notification in the active language (keys + params, never frozen text). */
export function useNotificationText() {
  const { tx, l, money } = useI18n();
  const { productById } = useCatalog();
  return (n: AppNotification) => {
    const params: Record<string, string | number> = { ...n.params };
    if (typeof params.productId === 'string') params.product = l(productById.get(params.productId)?.name) || String(params.productId);
    if (typeof params.status === 'string') {
      params.status = tx(n.key === 'notifications.paymentStatus' ? `paymentStatus.${params.status}` : `status.${params.status}`);
    }
    if (typeof params.total === 'number') params.total = money(params.total);
    return tx(n.key, params);
  };
}
