import type { LocationCollection, LocationDetail } from '@game/contracts';
import { render } from '@testing-library/react-native';
import * as Location from 'expo-location';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import type { WorldApi } from '../src/api/client';
import { resolveServerConfig } from '../src/config';
import { MapScreen } from '../src/MapScreen';

export const server = resolveServerConfig({ serverUrl: 'http://10.0.2.2:8080' });

export const CATEDRAL_ID = '88a29f2d-89e2-48c4-bd25-22e094468238';

/** Respuestas con la forma exacta de los contratos (datos de prueba, no datos del juego). */
export const collection: LocationCollection = {
  type: 'FeatureCollection',
  truncated: false,
  features: [
    {
      type: 'Feature',
      id: CATEDRAL_ID,
      geometry: { type: 'Point', coordinates: [-57.95616, -34.92281] },
      properties: { id: CATEDRAL_ID, originalName: 'Lugar de prueba', fictionName: 'Santuario de prueba', category: 'historic_structure', risk: 'extreme', sensitive: false },
    },
  ],
};

export const detail: LocationDetail = {
  id: CATEDRAL_ID,
  geometry: { type: 'Point', coordinates: [-57.95616, -34.92281] },
  original: { osmType: 'way', osmId: '1', name: 'Lugar de prueba', category: 'building=cathedral', tags: { building: 'cathedral' } } as LocationDetail['original'],
  fiction: { name: 'Santuario de prueba', category: 'historic_structure', condition: 'deteriorated', vegetation: 'high', risk: 'extreme' },
  safety: { sensitive: false, sensitiveReason: null, publicAccess: true },
  createdAt: '2026-12-17T00:00:00Z',
  updatedAt: '2026-12-17T00:00:00Z',
  updatedBy: 'dev-admin',
};

export function fakeApi(overrides: Partial<WorldApi> = {}): WorldApi & { calls: string[] } {
  const calls: string[] = [];
  return {
    calls,
    locations: jest.fn(async (bbox) => {
      calls.push(`locations:${bbox.join(',')}`);
      return collection;
    }),
    location: jest.fn(async (id) => {
      calls.push(`location:${id}`);
      return detail;
    }),
    ready: jest.fn(async () => true),
    ...overrides,
  };
}

export type WatchCb = (l: { coords: { latitude: number; longitude: number; accuracy: number | null }; timestamp: number }) => void;

/** Configura expo-location: permiso, servicios y una función para emitir posiciones. */
export function mockLocation(opts: { granted?: boolean; already?: boolean; canAskAgain?: boolean; services?: boolean } = {}) {
  const L = Location as jest.Mocked<typeof Location>;
  let cb: WatchCb | null = null;
  const remove = jest.fn();
  const perm = (granted: boolean) => ({ granted, canAskAgain: opts.canAskAgain ?? true, status: granted ? 'granted' : 'denied', expires: 'never' }) as never;
  L.getForegroundPermissionsAsync.mockResolvedValue(perm(!!opts.already));
  L.requestForegroundPermissionsAsync.mockResolvedValue(perm(opts.granted ?? true));
  L.hasServicesEnabledAsync.mockResolvedValue(opts.services ?? true);
  L.watchPositionAsync.mockImplementation(async (_o, c) => {
    cb = c as unknown as WatchCb;
    return { remove } as never;
  });
  return {
    L,
    remove,
    emit: (lon: number, lat: number, accuracy: number | null = 8) => cb?.({ coords: { latitude: lat, longitude: lon, accuracy }, timestamp: Date.now() }),
    watching: () => cb !== null,
  };
}

export function renderScreen(api: WorldApi) {
  return render(
    <SafeAreaProvider initialMetrics={{ frame: { x: 0, y: 0, width: 400, height: 800 }, insets: { top: 0, left: 0, right: 0, bottom: 0 } }}>
      <MapScreen api={api} server={server} />
    </SafeAreaProvider>,
  );
}

/** Simula que el mapa terminó de moverse (evento nativo onRegionDidChange). */
export function regionEvent(center: [number, number], zoom: number, userInteraction = false) {
  const d = 0.004;
  return { nativeEvent: { center, zoom, bearing: 0, pitch: 0, animated: false, userInteraction, bounds: [center[0] - d, center[1] - d, center[0] + d, center[1] + d] } };
}
