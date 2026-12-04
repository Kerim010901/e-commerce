/**
 * Thin HTTP client for the FastAPI backend.
 *
 * When `VITE_API_URL` is empty the app runs entirely on the mock data layer (`mockDb`),
 * which keeps the same service signatures. Point `VITE_API_URL` at the FastAPI server
 * (e.g. `http://localhost:8000/api/v1`) to switch every service to real HTTP calls.
 */
export const API_BASE_URL: string = (import.meta.env.VITE_API_URL ?? '').replace(/\/$/, '');
export const USE_MOCK_API = API_BASE_URL === '';

const TOKEN_KEY = 'fresora.token';

export function getToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setToken(token: string | null): void {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {
    /* storage unavailable — session lasts for this tab only */
  }
}

export class ApiError extends Error {
  status: number;
  /** Translation key the UI can show directly. */
  key: string;
  constructor(status: number, key: string, message?: string) {
    super(message ?? key);
    this.status = status;
    this.key = key;
  }
}

type Method = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

export async function http<T>(method: Method, path: string, body?: unknown): Promise<T> {
  const headers: Record<string, string> = { Accept: 'application/json' };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  let res: Response;
  try {
    res = await fetch(`${API_BASE_URL}${path}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
  } catch {
    throw new ApiError(0, 'errors.network');
  }
  if (!res.ok) {
    let key = 'errors.generic';
    try {
      const data = (await res.json()) as { detail?: string; key?: string };
      key = data.key ?? key;
    } catch {
      /* non-JSON error body */
    }
    if (res.status === 401) key = 'errors.unauthorized';
    if (res.status === 403) key = 'errors.forbidden';
    throw new ApiError(res.status, key);
  }
  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}

/**
 * Executes a service call against the backend or, when no backend is configured,
 * against the provided mock implementation. Keeps every service API-ready.
 */
export async function request<T>(method: Method, path: string, body: unknown, mock: () => T): Promise<T> {
  if (!USE_MOCK_API) return http<T>(method, path, body);
  return mock();
}
