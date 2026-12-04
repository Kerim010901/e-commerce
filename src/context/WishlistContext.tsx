import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { readStorage, writeStorage } from '@/utils/misc';

interface WishlistValue {
  ids: string[];
  has: (productId: string) => boolean;
  /** Returns true when the product was added, false when removed. */
  toggle: (productId: string) => boolean;
  remove: (productId: string) => void;
  clear: () => void;
}

const WishlistContext = createContext<WishlistValue | null>(null);
const KEY = 'fresora.wishlist';

export function WishlistProvider({ children }: { children: ReactNode }) {
  const [ids, setIds] = useState<string[]>(() => readStorage<string[]>(KEY, []));

  useEffect(() => {
    writeStorage(KEY, ids);
  }, [ids]);

  const toggle = useCallback(
    (productId: string) => {
      const adding = !ids.includes(productId);
      setIds((prev) => (prev.includes(productId) ? prev.filter((x) => x !== productId) : [productId, ...prev]));
      return adding;
    },
    [ids],
  );

  const value: WishlistValue = {
    ids,
    has: (id) => ids.includes(id),
    toggle,
    remove: (id) => setIds((prev) => prev.filter((x) => x !== id)),
    clear: () => setIds([]),
  };
  return <WishlistContext.Provider value={value}>{children}</WishlistContext.Provider>;
}

export function useWishlist(): WishlistValue {
  const ctx = useContext(WishlistContext);
  if (!ctx) throw new Error('useWishlist must be used inside WishlistProvider');
  return ctx;
}
