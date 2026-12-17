/**
 * Carga las ubicaciones ficticias de la porción visible del mapa desde GET /api/v1/world/locations.
 * Pide por celda de grilla (bbox.ts), cachea por celda en memoria y cancela pedidos viejos.
 */
import type { LocationCollection } from '@game/contracts';
import { useCallback, useRef, useState } from 'react';
import { ApiError, isAbort, type WorldApi } from '../api/client';
import { bboxKey, requestBboxForView, type Bbox } from './bbox';

export type WorldStatus = { kind: 'idle' } | { kind: 'zoom_in' } | { kind: 'loading' } | { kind: 'ok'; count: number; truncated: boolean } | { kind: 'error'; message: string };

const EMPTY: LocationCollection = { type: 'FeatureCollection', features: [], truncated: false };
const CACHE_LIMIT = 24;

export function useWorldLocations(api: WorldApi) {
  const [data, setData] = useState<LocationCollection>(EMPTY);
  const [status, setStatus] = useState<WorldStatus>({ kind: 'idle' });
  const cache = useRef(new Map<string, LocationCollection>());
  const inflight = useRef<AbortController | null>(null);
  const last = useRef<{ view: Bbox; zoom: number } | null>(null);

  const load = useCallback(
    async (view: Bbox, zoom: number, force = false) => {
      last.current = { view, zoom };
      const bbox = requestBboxForView(view, zoom);
      if (!bbox) {
        inflight.current?.abort();
        setStatus({ kind: 'zoom_in' });
        return;
      }
      const key = bboxKey(bbox);
      const hit = cache.current.get(key);
      if (hit && !force) {
        setData(hit);
        setStatus({ kind: 'ok', count: hit.features.length, truncated: hit.truncated });
        return;
      }
      inflight.current?.abort();
      const ctrl = new AbortController();
      inflight.current = ctrl;
      setStatus({ kind: 'loading' });
      try {
        const fc = await api.locations(bbox, ctrl.signal);
        if (ctrl.signal.aborted) return;
        cache.current.set(key, fc);
        if (cache.current.size > CACHE_LIMIT) cache.current.delete(cache.current.keys().next().value as string);
        setData(fc);
        setStatus({ kind: 'ok', count: fc.features.length, truncated: fc.truncated });
      } catch (e) {
        if (isAbort(e) || ctrl.signal.aborted) return;
        setStatus({ kind: 'error', message: e instanceof ApiError ? e.message : 'Error inesperado al cargar el mundo' });
      }
    },
    [api],
  );

  const retry = useCallback(() => {
    if (last.current) void load(last.current.view, last.current.zoom, true);
  }, [load]);

  return { data, status, load, retry };
}
