import type { Database } from '@/types';
import { createSeedDatabase, DB_VERSION } from '@/data/seed';

/**
 * In-browser stand-in for the PostgreSQL database. Data is seeded on first run and
 * persisted to localStorage, so orders, products and settings survive page refreshes.
 * Every mutation produces a new immutable snapshot, which React subscribes to.
 */
const STORAGE_KEY = 'fresora.db';

type Listener = () => void;
const listeners = new Set<Listener>();
let persistFailed = false;

function load(): Database {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Database;
      if (parsed.version === DB_VERSION && Array.isArray(parsed.products)) return parsed;
    }
  } catch {
    /* corrupted or unavailable storage → reseed */
  }
  const fresh = createSeedDatabase();
  persist(fresh);
  return fresh;
}

function persist(data: Database): boolean {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    persistFailed = false;
    return true;
  } catch {
    persistFailed = true;
    return false;
  }
}

let state: Database = load();

function emit() {
  listeners.forEach((l) => l());
}

export const mockDb = {
  get(): Database {
    return state;
  },
  subscribe(listener: Listener): () => void {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
  /** Applies a mutation to a deep copy of the database and commits it. */
  update<R>(mutator: (draft: Database) => R): R {
    const draft = structuredClone(state);
    const result = mutator(draft);
    state = draft;
    persist(state);
    emit();
    return result;
  },
  reset(): void {
    state = createSeedDatabase();
    persist(state);
    emit();
  },
  get storageFull(): boolean {
    return persistFailed;
  },
};

// Keep several open tabs in sync (e.g. storefront in one tab, admin in another).
if (typeof window !== 'undefined') {
  window.addEventListener('storage', (e) => {
    if (e.key !== STORAGE_KEY || !e.newValue) return;
    try {
      const next = JSON.parse(e.newValue) as Database;
      if (next.version === DB_VERSION) {
        state = next;
        emit();
      }
    } catch {
      /* ignore malformed payloads */
    }
  });
}
