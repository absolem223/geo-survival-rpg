import { act, fireEvent, screen, waitFor } from '@testing-library/react-native';
import * as MLRN from '@maplibre/maplibre-react-native';
import { ApiError } from '../src/api/client';
import { FIX_TIMEOUT_MS } from '../src/location/locationState';
import { CATEDRAL_ID, detail, fakeApi, mockLocation, regionEvent, renderScreen } from './helpers';

const cameraCalls = (MLRN as unknown as { __cameraCalls: Record<string, unknown>[] }).__cameraCalls;
const PLAZA: [number, number] = [-57.9545, -34.9215];

const props = (testID: string) => screen.getByTestId(testID).props as Record<string, unknown>;
const moveMap = (center: [number, number], zoom: number, user = false) =>
  act(() => (props('game-map').onRegionDidChange as (e: unknown) => void)(regionEvent(center, zoom, user)));

beforeEach(() => {
  cameraCalls.length = 0;
  jest.clearAllMocks();
});

describe('carga inicial del mapa', () => {
  it('usa nuestro estilo con PMTiles propias y arranca centrado en La Plata', async () => {
    mockLocation();
    await renderScreen(fakeApi());
    const style = props('game-map').mapStyle as { sources: Record<string, { url: string }>; glyphs: string; layers: { id: string }[] };
    expect(style.sources.basemap!.url).toBe('pmtiles://http://10.0.2.2:8080/tiles/la-plata.pmtiles');
    expect(style.glyphs).toBe('http://10.0.2.2:8080/fonts/{fontstack}/{range}.pbf');
    expect(style.layers.map((l) => l.id)).toEqual(expect.arrayContaining(['roads', 'buildings-3d', 'landcover-park', 'street-trees-r']));
    const cam = props('mlrn-camera');
    expect(cam.initialViewState).toMatchObject({ center: PLAZA });
    expect(screen.getByTestId('permission-rationale')).toBeTruthy();
    expect(screen.getByTestId('nav-inventory').props.accessibilityState).toMatchObject({ disabled: true });
  });

  it('muestra aviso si el mapa no carga', async () => {
    mockLocation();
    await renderScreen(fakeApi());
    await act(() => (props('game-map').onDidFailLoadingMap as () => void)());
    expect(screen.getByTestId('banner-map-error')).toBeTruthy();
  });
});

describe('ubicaciones ficticias (API)', () => {
  it('carga ubicaciones al mover el mapa y las pasa a la fuente GeoJSON', async () => {
    mockLocation();
    const api = fakeApi();
    await renderScreen(api);
    await moveMap(PLAZA, 16);
    await waitFor(() => expect(api.locations).toHaveBeenCalledTimes(1));
    const src = screen.getByTestId('mlrn-GeoJSONSource-game');
    await waitFor(() => expect((src.props.data as { features: unknown[] }).features).toHaveLength(1));
  });

  it('con zoom bajo no pide nada y sugiere acercar', async () => {
    mockLocation();
    const api = fakeApi();
    await renderScreen(api);
    await moveMap(PLAZA, 12);
    expect(api.locations).not.toHaveBeenCalled();
    expect(screen.getByTestId('hint-zoom')).toBeTruthy();
  });

  it('error de red → aviso con reintento', async () => {
    mockLocation();
    const api = fakeApi({ locations: jest.fn().mockRejectedValueOnce(new ApiError('network', 'No se pudo conectar con el servidor del juego')) });
    await renderScreen(api);
    await moveMap(PLAZA, 16);
    await screen.findByTestId('banner-api-error');
    expect(screen.getByText('No se pudo conectar con el servidor del juego')).toBeTruthy();
    (api.locations as jest.Mock).mockResolvedValueOnce({ type: 'FeatureCollection', features: [], truncated: false });
    await fireEvent.press(screen.getByTestId('api-retry'));
    await waitFor(() => expect(screen.queryByTestId('banner-api-error')).toBeNull());
    expect(api.locations).toHaveBeenCalledTimes(2);
  });

  it('al tocar una ubicación muestra su información real de la API', async () => {
    mockLocation();
    const api = fakeApi();
    await renderScreen(api);
    const src = screen.getByTestId('mlrn-GeoJSONSource-game');
    await act(() =>
      (src.props.onPress as (e: unknown) => void)({ stopPropagation: () => undefined, nativeEvent: { features: [{ properties: { id: CATEDRAL_ID } }] } }),
    );
    await screen.findByTestId('sheet-title');
    expect(api.location).toHaveBeenCalledWith(CATEDRAL_ID, expect.anything());
    expect(screen.getByText('Santuario de prueba')).toBeTruthy();
    expect(screen.getByText('Lugar de prueba')).toBeTruthy(); // nombre original OSM
    expect(screen.getByText('ESTRUCTURA HISTÓRICA')).toBeTruthy();
    expect(screen.getByText('Deteriorado')).toBeTruthy();
    expect(screen.getByText('Alta')).toBeTruthy();
    expect(screen.getByText('Extremo')).toBeTruthy();
    expect(screen.getByText('building=cathedral')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('sheet-close'));
    expect(screen.queryByTestId('location-sheet')).toBeNull();
  });

  it('error al cargar el detalle → aviso con reintento', async () => {
    mockLocation();
    const api = fakeApi({ location: jest.fn().mockRejectedValueOnce(new ApiError('http', 'No existe', 404, 'world.location_not_found')) });
    await renderScreen(api);
    await act(() =>
      (screen.getByTestId('mlrn-GeoJSONSource-game').props.onPress as (e: unknown) => void)({ stopPropagation: () => undefined, nativeEvent: { features: [{ properties: { id: CATEDRAL_ID } }] } }),
    );
    await screen.findByTestId('sheet-error');
    (api.location as jest.Mock).mockResolvedValue(detail);
    await fireEvent.press(screen.getByTestId('sheet-retry'));
    await screen.findByTestId('sheet-title');
  });
});

describe('GPS en primer plano', () => {
  it('permiso concedido: muestra el jugador, el radio de precisión y viaja a su posición', async () => {
    const gps = mockLocation({ granted: true });
    await renderScreen(fakeApi());
    await fireEvent.press(screen.getByTestId('grant-location'));
    await waitFor(() => expect(gps.watching()).toBe(true));
    expect(gps.L.requestForegroundPermissionsAsync).toHaveBeenCalled();
    expect(gps.L.requestBackgroundPermissionsAsync).not.toHaveBeenCalled();
    await act(() => gps.emit(-57.95, -34.92, 12));
    const player = screen.getByTestId('mlrn-GeoJSONSource-player').props.data as GeoJSON.FeatureCollection<GeoJSON.Point>;
    expect(player.features[0]!.geometry.coordinates).toEqual([-57.95, -34.92]);
    const acc = screen.getByTestId('mlrn-GeoJSONSource-player-accuracy').props.data as GeoJSON.FeatureCollection;
    expect(acc.features).toHaveLength(1);
    expect(screen.getByTestId('gps-status').props.children).toBe('GPS ACTIVO');
    expect(cameraCalls.at(-1)).toMatchObject({ fn: 'easeTo', center: [-57.95, -34.92] });
  });

  it('la posición se actualiza al moverse y el seguimiento mueve la cámara', async () => {
    const gps = mockLocation({ already: true });
    await renderScreen(fakeApi());
    await waitFor(() => expect(gps.watching()).toBe(true));
    await act(() => gps.emit(-57.95, -34.92));
    await fireEvent.press(screen.getByTestId('follow'));
    cameraCalls.length = 0;
    await act(() => gps.emit(-57.9505, -34.9203));
    const player = screen.getByTestId('mlrn-GeoJSONSource-player').props.data as GeoJSON.FeatureCollection<GeoJSON.Point>;
    expect(player.features[0]!.geometry.coordinates).toEqual([-57.9505, -34.9203]);
    expect(cameraCalls.at(-1)).toMatchObject({ fn: 'easeTo', center: [-57.9505, -34.9203] });
    // mover el mapa a mano corta el seguimiento
    await moveMap(PLAZA, 16, true);
    cameraCalls.length = 0;
    await act(() => gps.emit(-57.951, -34.9206));
    expect(cameraCalls).toHaveLength(0);
  });

  it('el botón de centrar lleva la cámara al jugador', async () => {
    const gps = mockLocation({ already: true });
    await renderScreen(fakeApi());
    await waitFor(() => expect(gps.watching()).toBe(true));
    await act(() => gps.emit(-57.95, -34.92));
    cameraCalls.length = 0;
    await fireEvent.press(screen.getByTestId('recenter'));
    expect(cameraCalls).toEqual([expect.objectContaining({ fn: 'easeTo', center: [-57.95, -34.92] })]);
  });

  it('permiso negado: el mapa sigue funcionando y se puede volver a pedir', async () => {
    mockLocation({ granted: false });
    await renderScreen(fakeApi());
    await fireEvent.press(screen.getByTestId('grant-location'));
    await screen.findByTestId('banner-denied');
    expect(screen.getByTestId('recenter').props.accessibilityState).toMatchObject({ disabled: true });
    expect((screen.getByTestId('mlrn-GeoJSONSource-player').props.data as GeoJSON.FeatureCollection).features).toHaveLength(0);
  });

  it('permiso bloqueado: ofrece ir a Ajustes', async () => {
    mockLocation({ granted: false, canAskAgain: false });
    await renderScreen(fakeApi());
    await fireEvent.press(screen.getByTestId('grant-location'));
    await screen.findByTestId('banner-blocked');
  });

  it('ubicación del sistema apagada: ofrece encenderla', async () => {
    const gps = mockLocation({ granted: true, services: false });
    await renderScreen(fakeApi());
    await fireEvent.press(screen.getByTestId('grant-location'));
    await screen.findByTestId('banner-services-off');
    gps.L.hasServicesEnabledAsync.mockResolvedValue(true);
    await fireEvent.press(screen.getByTestId('banner-services-off-action'));
    await waitFor(() => expect(gps.L.enableNetworkProviderAsync).toHaveBeenCalled());
    await waitFor(() => expect(gps.watching()).toBe(true));
  });

  it('GPS no disponible: sin fix en el tiempo límite muestra el aviso', async () => {
    jest.useFakeTimers();
    try {
      const gps = mockLocation({ already: true });
      await renderScreen(fakeApi());
      await waitFor(() => expect(gps.watching()).toBe(true));
      await act(() => jest.advanceTimersByTime(FIX_TIMEOUT_MS + 10));
      expect(screen.getByTestId('banner-unavailable')).toBeTruthy();
      await act(() => gps.emit(-57.95, -34.92, 120));
      expect(screen.queryByTestId('banner-unavailable')).toBeNull();
      expect(screen.getByTestId('gps-status').props.children).toBe('SEÑAL DÉBIL');
    } finally {
      jest.useRealTimers();
    }
  });

  it('fuera de La Plata avisa y no mueve la cámara', async () => {
    const gps = mockLocation({ already: true });
    await renderScreen(fakeApi());
    await waitFor(() => expect(gps.watching()).toBe(true));
    await act(() => gps.emit(-58.38, -34.6)); // CABA
    expect(screen.getByTestId('banner-outside')).toBeTruthy();
    expect(cameraCalls).toHaveLength(0);
  });
});

describe('privacidad', () => {
  it('la posición del jugador nunca viaja en los pedidos a la API', async () => {
    const gps = mockLocation({ already: true });
    const fetchSpy = jest.spyOn(globalThis, 'fetch');
    const api = fakeApi();
    await renderScreen(api);
    await waitFor(() => expect(gps.watching()).toBe(true));
    const me: [number, number] = [-57.951234, -34.921987];
    await act(() => gps.emit(me[0], me[1]));
    await moveMap(me, 17);
    await waitFor(() => expect(api.locations).toHaveBeenCalled());
    const sent = api.calls.join(' ');
    expect(sent).not.toContain(me[0].toFixed(5));
    expect(sent).not.toContain(me[1].toFixed(5));
    expect(fetchSpy).not.toHaveBeenCalled(); // la pantalla no hace otros pedidos por su cuenta
  });
});
