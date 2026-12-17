/**
 * Cliente HTTP de solo lectura para M03 World. Usa los tipos de @game/contracts (fuente de verdad).
 * Nunca envía la posición del jugador: solo el bbox de la porción de mapa visible (ver map/bbox.ts).
 */
import type { ErrorResponse, LocationCollection, LocationDetail } from '@game/contracts';
import type { Bbox } from '../map/bbox';

export type ApiErrorKind = 'network' | 'timeout' | 'http';

export class ApiError extends Error {
  constructor(
    public readonly kind: ApiErrorKind,
    message: string,
    public readonly status?: number,
    public readonly code?: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export interface WorldApi {
  locations(bbox: Bbox, signal?: AbortSignal): Promise<LocationCollection>;
  location(id: string, signal?: AbortSignal): Promise<LocationDetail>;
  ready(signal?: AbortSignal): Promise<boolean>;
}

export function createWorldApi(baseUrl: string, opts: { fetchImpl?: typeof fetch; timeoutMs?: number } = {}): WorldApi {
  const fetchImpl = opts.fetchImpl ?? fetch;
  const timeoutMs = opts.timeoutMs ?? 10_000;

  async function get<T>(path: string, outer?: AbortSignal): Promise<T> {
    const ctrl = new AbortController();
    let timedOut = false;
    const timer = setTimeout(() => {
      timedOut = true;
      ctrl.abort();
    }, timeoutMs);
    const onOuterAbort = () => ctrl.abort();
    outer?.addEventListener('abort', onOuterAbort);
    try {
      let res: Response;
      try {
        res = await fetchImpl(`${baseUrl}${path}`, { method: 'GET', headers: { accept: 'application/json' }, signal: ctrl.signal });
      } catch (e) {
        if (timedOut) throw new ApiError('timeout', `El servidor no respondió en ${Math.round(timeoutMs / 1000)} s`);
        if (outer?.aborted) throw e;
        throw new ApiError('network', 'No se pudo conectar con el servidor del juego');
      }
      if (!res.ok) {
        const body = (await res.json().catch(() => null)) as Partial<ErrorResponse> | null;
        throw new ApiError('http', body?.message ?? `HTTP ${res.status}`, res.status, body?.error);
      }
      return (await res.json()) as T;
    } finally {
      clearTimeout(timer);
      outer?.removeEventListener('abort', onOuterAbort);
    }
  }

  return {
    locations: (bbox, signal) => get<LocationCollection>(`/api/v1/world/locations?bbox=${bbox.map((n) => n.toFixed(5)).join(',')}`, signal),
    location: (id, signal) => get<LocationDetail>(`/api/v1/world/locations/${encodeURIComponent(id)}`, signal),
    ready: async (signal) => {
      await get<unknown>('/health', signal);
      return true;
    },
  };
}

export const isAbort = (e: unknown) => e instanceof Error && e.name === 'AbortError';
