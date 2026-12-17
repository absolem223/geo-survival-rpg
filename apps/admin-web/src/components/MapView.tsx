import type { LocationCollection } from '@game/contracts';
import { buildBaseStyle, categoryIcon, iconId, palette, TEXTURES } from '@game/map-style';
import { GAME_CATEGORY_IDS } from '@game/contracts';
import maplibregl, { type GeoJSONSource, type MapMouseEvent } from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { Protocol } from 'pmtiles';
import { useEffect, useRef } from 'react';
import { api } from '../api';

/** Plaza Moreno, aproximado: punto de partida de la cámara. */
const START: [number, number] = [-57.9545, -34.9215];
/** Límites del recorte de La Plata (coinciden con LA_PLATA_BBOX). */
const BOUNDS: [[number, number], [number, number]] = [[-58.2, -35.2], [-57.78, -34.82]];
const MIN_LOCATION_ZOOM = 14;
const GAME_SOURCE = 'game-locations';

const protocol = new Protocol();
maplibregl.addProtocol('pmtiles', protocol.tile);

const textures = TEXTURES as Record<string, () => { width: number; height: number; data: Uint8ClampedArray }>;
const icons = Object.fromEntries(GAME_CATEGORY_IDS.map((c) => [iconId(c), () => categoryIcon(c, 4)]));

interface Props {
  selectedId: string | null;
  refreshKey: number;
  onSelect: (id: string | null) => void;
  onStatus: (msg: string) => void;
  onLoaded: (fc: LocationCollection) => void;
  flyTo: [number, number] | null;
}

export function MapView({ selectedId, refreshKey, onSelect, onStatus, onLoaded, flyTo }: Props) {
  const container = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const handlers = useRef({ onSelect, onStatus, onLoaded });
  handlers.current = { onSelect, onStatus, onLoaded };

  const reload = useRef<() => void>(() => {});

  useEffect(() => {
    const origin = window.location.origin;
    const map = new maplibregl.Map({
      container: container.current!,
      style: buildBaseStyle({
        tilesUrl: `pmtiles://${origin}/tiles/la-plata.pmtiles`,
        glyphsUrl: `${origin}/fonts/{fontstack}/{range}.pbf`,
      }),
      center: START,
      zoom: 15.6,
      pitch: 45,
      maxBounds: BOUNDS,
      minZoom: 11,
      maxZoom: 19,
    });
    mapRef.current = map;
    (window as unknown as { __map: maplibregl.Map }).__map = map;
    map.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), 'top-left');
    map.addControl(new maplibregl.ScaleControl({ unit: 'metric' }), 'bottom-left');

    // Texturas e íconos pixel art: se generan al vuelo cuando el estilo los pide.
    map.on('styleimagemissing', (e) => {
      const make = textures[e.id] ?? icons[e.id];
      if (make && !map.hasImage(e.id)) map.addImage(e.id, make(), { pixelRatio: 2 });
    });

    const load = async () => {
      if (map.getZoom() < MIN_LOCATION_ZOOM) {
        (map.getSource(GAME_SOURCE) as GeoJSONSource | undefined)?.setData({ type: 'FeatureCollection', features: [] });
        handlers.current.onStatus(`Acercá el mapa (zoom ${MIN_LOCATION_ZOOM}+) para ver las ubicaciones del juego`);
        return;
      }
      const b = map.getBounds();
      try {
        const fc = await api.locations([b.getWest(), b.getSouth(), b.getEast(), b.getNorth()]);
        (map.getSource(GAME_SOURCE) as GeoJSONSource | undefined)?.setData(fc as unknown as Parameters<GeoJSONSource["setData"]>[0]);
        handlers.current.onLoaded(fc);
        handlers.current.onStatus(`${fc.features.length} ubicaciones en pantalla${fc.truncated ? ' (recortado)' : ''}`);
      } catch (err) {
        handlers.current.onStatus(`No se pudieron cargar ubicaciones: ${(err as Error).message}`);
      }
    };
    reload.current = () => void load();

    map.on('load', () => {
      map.addSource(GAME_SOURCE, { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
      map.addLayer({
        id: 'game-selected',
        type: 'circle',
        source: GAME_SOURCE,
        filter: ['==', ['get', 'id'], ''],
        paint: { 'circle-radius': 26, 'circle-color': palette.gold, 'circle-opacity': 0.18, 'circle-stroke-color': palette.gold, 'circle-stroke-width': 2, 'circle-pitch-alignment': 'map' },
      });
      map.addLayer({
        id: 'game-icons',
        type: 'symbol',
        source: GAME_SOURCE,
        // Los "landmark" genéricos son mayoría (edificios con nombre sin otra señal):
        // solo aparecen muy cerca para no tapar el mapa. El resto, desde zoom 14.
        layout: {
          'icon-image': [
            'step', ['zoom'],
            ['case', ['==', ['get', 'category'], 'landmark'], '', ['concat', 'icon-', ['get', 'category']]],
            17.5, ['concat', 'icon-', ['get', 'category']],
          ],
          'icon-size': 1,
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
        },
        paint: { 'text-color': palette.gold, 'text-halo-color': palette.halo, 'text-halo-width': 2 },
      });
      void load();
    });
    map.on('moveend', () => void load());

    map.on('click', 'game-icons', (e) => {
      const id = e.features?.[0]?.properties?.id as string | undefined;
      if (id) handlers.current.onSelect(id);
    });
    // Click en un edificio o parque: selecciona la ubicación de juego más cercana dentro de ~60 m.
    const pickNearest = async (e: MapMouseEvent) => {
      if (map.queryRenderedFeatures(e.point, { layers: ['game-icons'] }).length) return;
      const d = 0.0006;
      const { lng, lat } = e.lngLat;
      try {
        const fc = await api.locations([lng - d, lat - d, lng + d, lat + d]);
        const nearest = fc.features
          .map((f) => ({ f, dist: Math.hypot(f.geometry.coordinates[0] - lng, f.geometry.coordinates[1] - lat) }))
          .sort((a, b) => a.dist - b.dist)[0];
        handlers.current.onSelect(nearest ? nearest.f.id : null);
      } catch {
        /* sin selección */
      }
    };
    for (const layer of ['buildings-3d', 'buildings-flat', 'landcover-park']) {
      map.on('click', layer, (e) => void pickNearest(e));
      map.on('mouseenter', layer, () => (map.getCanvas().style.cursor = 'pointer'));
      map.on('mouseleave', layer, () => (map.getCanvas().style.cursor = ''));
    }
    map.on('mouseenter', 'game-icons', () => (map.getCanvas().style.cursor = 'pointer'));
    map.on('mouseleave', 'game-icons', () => (map.getCanvas().style.cursor = ''));

    return () => map.remove();
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (map?.getLayer('game-selected')) map.setFilter('game-selected', ['==', ['get', 'id'], selectedId ?? '']);
  }, [selectedId]);

  useEffect(() => {
    if (refreshKey > 0) reload.current();
  }, [refreshKey]);

  useEffect(() => {
    if (flyTo) mapRef.current?.flyTo({ center: flyTo, zoom: Math.max(mapRef.current.getZoom(), 16.5), essential: true });
  }, [flyTo]);

  return <div ref={container} className="map" />;
}
