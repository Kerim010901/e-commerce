import { createContext, useContext, useSyncExternalStore, type ReactNode } from 'react';
import type { Database } from '@/types';
import { mockDb } from '@/services/mockDb';

/**
 * Exposes the current application data snapshot. With the mock layer this is the
 * localStorage database; when the FastAPI backend is connected, this provider is the
 * single place that would hydrate the snapshot from `GET /bootstrap` (scoped per role).
 */
const DataContext = createContext<Database | null>(null);

export function DataProvider({ children }: { children: ReactNode }) {
  const snapshot = useSyncExternalStore(mockDb.subscribe, mockDb.get, mockDb.get);
  return <DataContext.Provider value={snapshot}>{children}</DataContext.Provider>;
}

export function useData(): Database {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error('useData must be used inside DataProvider');
  return ctx;
}
