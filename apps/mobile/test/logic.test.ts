import { ApiError, createWorldApi } from '../src/api/client';
import { DEFAULT_SERVER_URL, resolveServerConfig } from '../src/config';
import { bboxArea, requestBboxForView, snapToGrid, type Bbox } from '../src/map/bbox';
import { circlePolygon, distanceMeters, insideLaPlata, nearestLocation } from '../src/map/geo';
import { initialLocationState, locationReducer, POOR_ACCURACY_M } from '../src/location/locationState';
import { collection } from './helpers';

describe('config', () => {
  it('por defecto usa localhost:8080 (emulador/USB con adb reverse) y nuestras PMTiles', () => {
    const c = resolveServerConfig({});
    expect(c.apiBaseUrl).toBe(DEFAULT_SERVER_URL);
    expect(c.tilesUrl).toBe('pmtiles://http://localhost:8080/tiles/la-plata.pmtiles');
    expect(c.glyphsUrl).toBe('http://localhost:8080/fonts/{fontstack}/{range}.pbf');
  });
  it('acepta otra URL de servidor y otro origen para teselas', () => {
    const c = resolveServerConfig({ serverUrl: 'http://10.0.2.2:8080/', tilesBaseUrl: 'https://cdn.example.test' });
    expect(c.apiBaseUrl).toBe('http://10.0.2.2:8080');
    expect(c.tilesUrl).toBe('pmtiles://https://cdn.example.test/tiles/la-plata.pmtiles');
  });
  it('rechaza URLs sin esquema', () => {
    expect(() => resolveServerConfig({ serverUrl: '192.168.0.10:8080' })).toThrow(/http/);
  });
});

describe('cliente de la API', () => {
  const ok = (body: unknown) => Promise.resolve(new Response(JSON.stringify(body), { status: 200 }));

  it('pide GET /api/v1/world/locations con el bbox', async () => {
    const fetchImpl = jest.fn(() => ok(collection));
    const api = createWorldApi('http://h:8080', { fetchImpl: fetchImpl as unknown as typeof fetch });
    const res = await api.locations([-58, -35, -57.9, -34.9]);
    expect(res.features).toHaveLength(1);
    const [url, init] = fetchImpl.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe('http://h:8080/api/v1/world/locations?bbox=-58.00000,-35.00000,-57.90000,-34.90000');
    expect(init.method).toBe('GET');
    expect(init.body).toBeUndefined();
  });

  it('error de red → ApiError network', async () => {
    const api = createWorldApi('http://h', { fetchImpl: (() => Promise.reject(new TypeError('Network request failed'))) as typeof fetch });
    await expect(api.location('x')).rejects.toMatchObject({ kind: 'network' });
  });

  it('timeout → ApiError timeout', async () => {
    const fetchImpl = ((_u: string, init: RequestInit) =>
      new Promise((_r, rej) => init.signal?.addEventListener('abort', () => rej(Object.assign(new Error('aborted'), { name: 'AbortError' }))))) as unknown as typeof fetch;
    const api = createWorldApi('http://h', { fetchImpl, timeoutMs: 20 });
    await expect(api.location('x')).rejects.toMatchObject({ kind: 'timeout' });
  });

  it('HTTP 4xx/5xx → ApiError http con el código del contrato', async () => {
    const fetchImpl = (() =>
      Promise.resolve(new Response(JSON.stringify({ error: 'world.location_not_found', message: 'No existe' }), { status: 404 }))) as typeof fetch;
    const api = createWorldApi('http://h', { fetchImpl });
    const err = (await api.location('x').catch((e) => e)) as ApiError;
    expect(err).toBeInstanceOf(ApiError);
    expect(err).toMatchObject({ kind: 'http', status: 404, code: 'world.location_not_found', message: 'No existe' });
  });
});

describe('bbox por grilla (privacidad)', () => {
  const view: Bbox = [-57.9561, -34.9231, -57.9521, -34.9201];
  it('expande la vista a celdas fijas de zoom 14', () => {
    const s = snapToGrid(view);
    expect(s[0]).toBeLessThanOrEqual(view[0]);
    expect(s[3]).toBeGreaterThanOrEqual(view[3]);
    // dos vistas cercanas dentro de la misma celda piden exactamente lo mismo
    expect(snapToGrid([view[0] + 0.0005, view[1] + 0.0005, view[2] + 0.0005, view[3] + 0.0005])).toEqual(s);
  });
  it('no pide nada con zoom bajo ni áreas mayores al límite del servidor', () => {
    expect(requestBboxForView(view, 13)).toBeNull();
    expect(requestBboxForView([-58.3, -35.3, -57.6, -34.7], 14)).toBeNull();
    const b = requestBboxForView(view, 16)!;
    expect(bboxArea(b)).toBeLessThanOrEqual(0.05);
  });
});

describe('geo', () => {
  it('distancia, pertenencia a La Plata y círculo de precisión', () => {
    expect(distanceMeters([-57.95, -34.92], [-57.95, -34.921])).toBeCloseTo(111, 0);
    expect(insideLaPlata([-57.95, -34.92])).toBe(true);
    expect(insideLaPlata([-58.38, -34.6])).toBe(false); // CABA
    const c = circlePolygon([-57.95, -34.92], 30);
    const ring = c.geometry.coordinates[0]!;
    expect(ring[0]).toEqual(ring[ring.length - 1]);
    expect(distanceMeters([-57.95, -34.92], ring[5] as [number, number])).toBeCloseTo(30, 0);
  });
  it('zona actual = ubicación más cercana dentro del radio', () => {
    expect(nearestLocation([-57.9562, -34.9228], collection.features, 150)?.properties.fictionName).toBe('Santuario de prueba');
    expect(nearestLocation([-57.9, -34.9], collection.features, 150)).toBeNull();
  });
});

describe('estado de ubicación', () => {
  const fix = (accuracy: number | null) => ({ type: 'fix' as const, fix: { lon: -57.95, lat: -34.92, accuracy, timestamp: 1 } });
  it('permiso concedido → buscando → con posición', () => {
    let s = locationReducer(initialLocationState, { type: 'request' });
    s = locationReducer(s, { type: 'permission', granted: true, canAskAgain: true });
    expect(s.status).toBe('searching');
    s = locationReducer(s, fix(6));
    expect(s).toMatchObject({ status: 'tracking', degraded: false });
  });
  it('permiso negado (se puede volver a pedir) y bloqueado', () => {
    expect(locationReducer(initialLocationState, { type: 'permission', granted: false, canAskAgain: true }).status).toBe('denied');
    expect(locationReducer(initialLocationState, { type: 'permission', granted: false, canAskAgain: false }).status).toBe('blocked');
  });
  it('precisión pobre o desconocida marca la señal como débil', () => {
    expect(locationReducer(initialLocationState, fix(POOR_ACCURACY_M + 1)).degraded).toBe(true);
    expect(locationReducer(initialLocationState, fix(null)).degraded).toBe(true);
  });
  it('sin fix a tiempo → no disponible; servicios apagados', () => {
    const searching = locationReducer(initialLocationState, { type: 'permission', granted: true, canAskAgain: true });
    expect(locationReducer(searching, { type: 'timeout' }).status).toBe('unavailable');
    expect(locationReducer(searching, { type: 'services', enabled: false }).status).toBe('services_off');
  });
  it('ignora coordenadas inválidas', () => {
    const s = locationReducer(initialLocationState, { type: 'fix', fix: { lon: NaN, lat: 1, accuracy: 5, timestamp: 1 } });
    expect(s).toBe(initialLocationState);
  });
});

describe('sprites empaquetados', () => {
  it('están al día con @game/map-style (correr `pnpm sprites` si falla)', () => {
    const { GAME_CATEGORY_IDS } = require('@game/contracts');
    const { TEXTURES, iconId, PLAYER_ICON_ID } = require('@game/map-style');
    const expected = [...Object.keys(TEXTURES), ...GAME_CATEGORY_IDS.map(iconId), PLAYER_ICON_ID].sort();
    expect(require('../assets/sprites/manifest.json')).toEqual(expected);
    expect(Object.keys(require('../assets/sprites').SPRITES).sort()).toEqual(expected);
  });
});
