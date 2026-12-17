/**
 * Mapa del juego: estilo base compartido (@game/map-style) sobre nuestras PMTiles, más las capas
 * del mundo ficticio y del jugador. El jugador se dibuja con un sprite propio (no con el puck nativo)
 * a partir de la posición de expo-location, que nunca sale del teléfono.
 */
import type { LocationCollection } from '@game/contracts';
import { buildBaseStyle, palette, PLAYER_ICON_ID } from '@game/map-style';
import {
  Camera,
  GeoJSONSource,
  Images,
  Layer,
  Map,
  type CameraRef,
  type MapProps,
  type PressEventWithFeatures,
  type ViewStateChangeEvent,
} from '@maplibre/maplibre-react-native';
import { forwardRef, useImperativeHandle, useMemo, useRef } from 'react';
import type { NativeSyntheticEvent } from 'react-native';
import { SPRITES } from '../../assets/sprites';
import type { ServerConfig } from '../config';
import type { Fix } from '../location/locationState';
import type { Bbox } from './bbox';
import { circlePolygon, LA_PLATA_BBOX, LA_PLATA_CENTER } from './geo';

export const INITIAL_ZOOM = 15;
export const PLAYER_ZOOM = 17;
const BOUNDS_PAD = 0.05;

export interface GameMapHandle {
  centerOn(lonLat: [number, number], zoom?: number): void;
  zoomBy(delta: number): void;
}

interface Props {
  server: ServerConfig;
  locations: LocationCollection;
  selectedId: string | null;
  fix: Fix | null;
  degraded: boolean;
  onViewChange: (view: Bbox, zoom: number, userInteraction: boolean) => void;
  onSelect: (id: string | null) => void;
  onMapError: () => void;
  onMapLoaded: () => void;
}

export const GameMap = forwardRef<GameMapHandle, Props>(function GameMap(
  { server, locations, selectedId, fix, degraded, onViewChange, onSelect, onMapError, onMapLoaded },
  ref,
) {
  const camera = useRef<CameraRef>(null);
  const zoom = useRef(INITIAL_ZOOM);
  // @game/map-style tipa con style-spec 24 (la de maplibre-gl web); MapLibre RN usa 26. El JSON es el mismo:
  // el cast solo concilia las dos copias de los tipos.
  const mapStyle = useMemo(
    () => buildBaseStyle({ tilesUrl: server.tilesUrl, glyphsUrl: server.glyphsUrl }) as unknown as MapProps['mapStyle'],
    [server],
  );

  useImperativeHandle(ref, () => ({
    centerOn: (center, z) => camera.current?.easeTo({ center, zoom: z ?? Math.max(zoom.current, PLAYER_ZOOM), duration: 700 }),
    zoomBy: (d) => camera.current?.zoomTo(Math.min(19, Math.max(11, zoom.current + d)), { duration: 250 }),
  }));

  const playerPoint = useMemo<GeoJSON.FeatureCollection>(
    () => ({
      type: 'FeatureCollection',
      features: fix ? [{ type: 'Feature', properties: { degraded }, geometry: { type: 'Point', coordinates: [fix.lon, fix.lat] } }] : [],
    }),
    [fix, degraded],
  );
  const accuracy = useMemo<GeoJSON.FeatureCollection>(
    () => ({
      type: 'FeatureCollection',
      features: fix?.accuracy ? [circlePolygon([fix.lon, fix.lat], fix.accuracy)] : [],
    }),
    [fix],
  );

  const onRegion = (e: NativeSyntheticEvent<ViewStateChangeEvent>) => {
    const { bounds, zoom: z, userInteraction } = e.nativeEvent;
    zoom.current = z;
    onViewChange([bounds[0], bounds[1], bounds[2], bounds[3]], z, userInteraction);
  };

  const onLocationPress = (e: NativeSyntheticEvent<PressEventWithFeatures>) => {
    e.stopPropagation();
    const id = e.nativeEvent.features.find((f) => f.properties?.id)?.properties?.id as string | undefined;
    onSelect(id ?? null);
  };

  return (
    <Map
      testID="game-map"
      style={{ flex: 1 }}
      mapStyle={mapStyle}
      logo={false}
      attribution
      attributionPosition={{ bottom: 8, left: 8 }}
      compass
      compassPosition={{ top: 8, left: 8 }}
      onRegionDidChange={onRegion}
      onPress={() => onSelect(null)}
      onDidFinishLoadingMap={onMapLoaded}
      onDidFailLoadingMap={onMapError}
    >
      <Camera
        ref={camera}
        initialViewState={{ center: LA_PLATA_CENTER, zoom: INITIAL_ZOOM, pitch: 35 }}
        minZoom={11}
        maxZoom={19}
        maxBounds={[LA_PLATA_BBOX[0] - BOUNDS_PAD, LA_PLATA_BBOX[1] - BOUNDS_PAD, LA_PLATA_BBOX[2] + BOUNDS_PAD, LA_PLATA_BBOX[3] + BOUNDS_PAD]}
      />
      <Images images={SPRITES} />

      <GeoJSONSource id="player-accuracy" data={accuracy}>
        <Layer id="player-accuracy-fill" type="fill" paint={{ 'fill-color': palette.gold, 'fill-opacity': 0.12 }} />
        <Layer id="player-accuracy-line" type="line" paint={{ 'line-color': palette.gold, 'line-width': 1.5, 'line-dasharray': [2, 2] }} />
      </GeoJSONSource>

      <GeoJSONSource id="game" data={locations} onPress={onLocationPress} hitbox={{ top: 12, bottom: 12, left: 12, right: 12 }}>
        <Layer
          id="game-selected"
          type="circle"
          filter={['==', ['get', 'id'], selectedId ?? '']}
          paint={{ 'circle-radius': 26, 'circle-color': palette.gold, 'circle-opacity': 0.25, 'circle-stroke-color': palette.gold, 'circle-stroke-width': 2 }}
        />
        <Layer
          id="game-icons"
          type="symbol"
          layout={{
            // Igual que el admin web: los "landmark" genéricos solo de cerca.
            'icon-image': [
              'step', ['zoom'],
              ['case', ['==', ['get', 'category'], 'landmark'], '', ['concat', 'icon-', ['get', 'category']]],
              17.5, ['concat', 'icon-', ['get', 'category']],
            ],
            'icon-allow-overlap': false,
            'symbol-sort-key': ['match', ['get', 'category'], 'historic_structure', 0, 'transit_hub', 1, 'natural_resource_area', 2, 10],
            'text-field': [
              'step', ['zoom'], '',
              16, ['case', ['==', ['get', 'category'], 'landmark'], '', ['get', 'fictionName']],
              18, ['get', 'fictionName'],
            ],
            'text-font': ['Noto Sans Bold'],
            'text-size': 11,
            'text-offset': [0, 1.9],
            'text-anchor': 'top',
            'text-optional': true,
            'text-max-width': 10,
          }}
          paint={{ 'text-color': palette.gold, 'text-halo-color': palette.halo, 'text-halo-width': 2 }}
        />
      </GeoJSONSource>

      <GeoJSONSource id="player" data={playerPoint}>
        <Layer
          id="player-ring"
          type="circle"
          paint={{ 'circle-radius': 14, 'circle-color': palette.void, 'circle-opacity': 0.55, 'circle-stroke-width': 2, 'circle-stroke-color': ['case', ['get', 'degraded'], palette.danger, palette.gold] }}
        />
        <Layer id="player-icon" type="symbol" layout={{ 'icon-image': PLAYER_ICON_ID, 'icon-allow-overlap': true, 'icon-ignore-placement': true }} />
      </GeoJSONSource>
    </Map>
  );
});
