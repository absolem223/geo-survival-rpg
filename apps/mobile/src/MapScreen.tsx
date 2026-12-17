import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ApiError, isAbort, type WorldApi } from './api/client';
import type { ServerConfig } from './config';
import type { Bbox } from './map/bbox';
import { GameMap, type GameMapHandle } from './map/GameMap';
import { insideLaPlata, nearestLocation } from './map/geo';
import { useWorldLocations } from './map/useWorldLocations';
import { useForegroundLocation } from './location/useForegroundLocation';
import { mono, palette, pixel } from './theme/theme';
import { BottomNav } from './ui/BottomNav';
import { LocationPrompt } from './ui/LocationPrompt';
import { LocationSheet, type DetailState } from './ui/LocationSheet';
import { MapControls } from './ui/MapControls';
import { PixelButton } from './ui/PixelButton';
import { TopHud } from './ui/TopHud';

/** Radio para nombrar la zona actual con la ubicación de juego más cercana. */
const ZONE_RADIUS_M = 150;

export function MapScreen({ api, server }: { api: WorldApi; server: ServerConfig }) {
  const insets = useSafeAreaInsets();
  const map = useRef<GameMapHandle>(null);
  const loc = useForegroundLocation();
  const world = useWorldLocations(api);
  const [selected, setSelected] = useState<DetailState | null>(null);
  const [following, setFollowing] = useState(false);
  const [mapError, setMapError] = useState(false);
  const flewToPlayer = useRef(false);
  const detailCtrl = useRef<AbortController | null>(null);

  const fix = loc.state.fix;
  const player = useMemo<[number, number] | null>(() => (fix ? [fix.lon, fix.lat] : null), [fix]);
  const playerInside = player ? insideLaPlata(player) : false;

  // Primer fix dentro de La Plata: el mapa viaja al jugador una sola vez. Con "seguirme", en cada fix.
  useEffect(() => {
    if (!player || !playerInside) return;
    if (!flewToPlayer.current || following) {
      flewToPlayer.current = true;
      map.current?.centerOn(player);
    }
  }, [player, playerInside, following]);

  const select = useCallback(
    async (id: string | null) => {
      detailCtrl.current?.abort();
      if (!id) {
        setSelected(null);
        return;
      }
      const ctrl = new AbortController();
      detailCtrl.current = ctrl;
      setSelected({ status: 'loading', id });
      try {
        const detail = await api.location(id, ctrl.signal);
        if (!ctrl.signal.aborted) setSelected({ status: 'ready', id, detail });
      } catch (e) {
        if (isAbort(e) || ctrl.signal.aborted) return;
        setSelected({ status: 'error', id, message: e instanceof ApiError ? e.message : 'No se pudo cargar la ubicación' });
      }
    },
    [api],
  );

  const onViewChange = useCallback(
    (view: Bbox, zoom: number, userInteraction: boolean) => {
      if (userInteraction) setFollowing(false); // mover el mapa a mano corta el seguimiento
      void world.load(view, zoom);
    },
    [world.load],
  );

  const zone = useMemo(() => {
    if (!player) return 'La Plata · sin posición';
    if (!playerInside) return 'Fuera del mundo de juego';
    const near = nearestLocation(player, world.data.features, ZONE_RADIUS_M);
    return near ? near.properties.fictionName : 'Zona sin explorar';
  }, [player, playerInside, world.data]);

  const canLocate = loc.state.status === 'tracking' && playerInside;
  const showOutside = loc.state.status === 'tracking' && !playerInside;

  return (
    <View style={styles.root}>
      <GameMap
        ref={map}
        server={server}
        locations={world.data}
        selectedId={selected?.id ?? null}
        fix={fix}
        degraded={loc.state.degraded}
        onViewChange={onViewChange}
        onSelect={(id) => void select(id)}
        onMapError={() => setMapError(true)}
        onMapLoaded={() => setMapError(false)}
      />

      <View style={[styles.top, { paddingTop: insets.top + 6 }]} pointerEvents="box-none">
        <TopHud zone={zone} location={loc.state} />
        <LocationPrompt state={loc.state} onRequest={() => void loc.request()} onSkip={loc.skip} onEnableServices={() => void loc.enableServices()} onOpenSettings={loc.openSettings} />
        {showOutside ? (
          <View style={[pixel.panel, styles.note]} testID="banner-outside">
            <Text style={pixel.text}>Estás fuera de La Plata. El mundo del juego cubre solo La Plata; tu marcador no se ve en este mapa.</Text>
          </View>
        ) : null}
        {mapError ? (
          <View style={[pixel.panel, styles.note, { borderColor: palette.danger }]} testID="banner-map-error">
            <Text style={pixel.text}>No se pudo cargar el mapa desde {server.apiBaseUrl}. Revisá que el servidor esté levantado.</Text>
          </View>
        ) : null}
        {world.status.kind === 'error' ? (
          <View style={[pixel.panel, styles.note, styles.row, { borderColor: palette.danger }]} testID="banner-api-error">
            <Text style={[pixel.text, { flex: 1 }]}>{world.status.message}</Text>
            <PixelButton label="REINTENTAR" onPress={world.retry} accessibilityLabel="Reintentar carga del mundo" testID="api-retry" />
          </View>
        ) : null}
      </View>

      <View style={[styles.controls, { bottom: (selected ? 340 : 90) + insets.bottom }]} pointerEvents="box-none">
        <MapControls
          canLocate={canLocate}
          following={following}
          onRecenter={() => player && map.current?.centerOn(player)}
          onToggleFollow={() => setFollowing((f) => !f)}
          onZoomIn={() => map.current?.zoomBy(1)}
          onZoomOut={() => map.current?.zoomBy(-1)}
        />
      </View>

      <View style={styles.bottom} pointerEvents="box-none">
        {world.status.kind === 'zoom_in' && !selected ? (
          <Text style={styles.hint} testID="hint-zoom">
            ACERCÁ EL MAPA PARA VER LUGARES
          </Text>
        ) : null}
        {selected ? (
          <View style={styles.sheetWrap}>
            <LocationSheet state={selected} player={playerInside ? player : null} onClose={() => void select(null)} onRetry={() => void select(selected.id)} />
          </View>
        ) : null}
        <BottomNav bottomInset={insets.bottom} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: palette.void },
  top: { position: 'absolute', left: 8, right: 8, top: 0, gap: 6 },
  note: { padding: 8 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  controls: { position: 'absolute', right: 10 },
  bottom: { position: 'absolute', left: 0, right: 0, bottom: 0 },
  sheetWrap: { paddingHorizontal: 8, paddingBottom: 6 },
  hint: { alignSelf: 'center', fontFamily: mono, fontSize: 11, color: palette.text, backgroundColor: palette.halo, paddingHorizontal: 10, paddingVertical: 4, marginBottom: 6, borderWidth: 2, borderColor: palette.goldDim },
});
