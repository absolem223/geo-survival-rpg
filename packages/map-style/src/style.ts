/**
 * Estilo MapLibre del mapa base: geografía real de La Plata con estética pixel solarpunk.
 * La geografía no se altera: el look sale de colores, texturas, íconos y extrusiones.
 */
import type { StyleSpecification, SymbolLayerSpecification } from '@maplibre/maplibre-gl-style-spec';
import { palette } from './palette';

export interface BaseStyleOptions {
  /** URL de la fuente vectorial, por ejemplo `pmtiles://https://host/tiles/la-plata.pmtiles` */
  tilesUrl: string;
  /** Plantilla de glifos, por ejemplo `https://host/fonts/{fontstack}/{range}.pbf` */
  glyphsUrl: string;
}

export const FONT_REGULAR = ['Noto Sans Regular'];
export const FONT_BOLD = ['Noto Sans Bold'];
export const BASEMAP_SOURCE = 'basemap';

const roadWidth = (major: number, minor: number) =>
  ['interpolate', ['exponential', 1.6], ['zoom'], 12, ['case', ['in', ['get', 'class'], ['literal', ['motorway', 'trunk', 'primary', 'secondary']]], major * 0.35, minor * 0.25], 18, ['case', ['in', ['get', 'class'], ['literal', ['motorway', 'trunk', 'primary', 'secondary']]], major * 6, minor * 6]] as unknown as number;

const buildingHeight = [
  'case',
  ['has', 'height'], ['to-number', ['get', 'height']],
  ['has', 'levels'], ['*', 3.2, ['to-number', ['get', 'levels']]],
  ['==', ['get', 'kind'], 'landmark'], 18,
  7,
] as unknown as number;

/** Techos según altura: landmarks de ladrillo, edificios altos de hormigón, bajos de chapa oxidada. */
const buildingPattern = [
  'case',
  ['==', ['get', 'kind'], 'landmark'], 'tex-landmark',
  ['>', buildingHeight, 12], 'tex-concrete',
  ['==', ['%', ['round', ['*', buildingHeight, 10]], 3], 0], 'tex-building',
  'tex-roof-rust',
] as unknown as string;

const MINOR_ROADS = ['residential', 'tertiary', 'unclassified', 'living_street', 'service', 'secondary', 'primary'];

/** Arbolado de vereda: decoración en ambas veredas de las calles (La Plata es una ciudad muy arbolada). */
const streetTrees = (side: 1 | -1, image: string): SymbolLayerSpecification => ({
  id: `street-trees-${side > 0 ? 'r' : 'l'}`,
  type: 'symbol' as const,
  source: BASEMAP_SOURCE,
  'source-layer': 'roads',
  minzoom: 15.5,
  filter: ['in', ['get', 'class'], ['literal', MINOR_ROADS]],
  layout: {
    'symbol-placement': 'line' as const,
    'symbol-spacing': ['interpolate', ['linear'], ['zoom'], 15.5, 60, 18, 34],
    'icon-image': image,
    'icon-rotation-alignment': 'map' as const,
    'icon-keep-upright': false,
    'icon-allow-overlap': true,
    'icon-ignore-placement': true,
    'icon-size': ['interpolate', ['linear'], ['zoom'], 15.5, 0.55, 18, 1.1],
    'icon-offset': [0, side * 16],
  },
  paint: { 'icon-opacity': ['interpolate', ['linear'], ['zoom'], 15.5, 0, 16, 0.95] },
} as unknown as SymbolLayerSpecification);

export function buildBaseStyle(opts: BaseStyleOptions): StyleSpecification {
  return {
    version: 8,
    name: 'La Plata — solarpunk pixel',
    glyphs: opts.glyphsUrl,
    sources: {
      [BASEMAP_SOURCE]: {
        type: 'vector',
        url: opts.tilesUrl,
        attribution: '<a href="https://www.openstreetmap.org/copyright" target="_blank">© OpenStreetMap contributors</a>',
      },
    },
    layers: [
      { id: 'ground', type: 'background', paint: { 'background-color': palette.ground, 'background-pattern': 'tex-ground' } },
      {
        id: 'landcover-urban',
        type: 'fill',
        source: BASEMAP_SOURCE,
        'source-layer': 'landcover',
        filter: ['in', ['get', 'kind'], ['literal', ['urban', 'industrial', 'cemetery']]],
        paint: {
          'fill-color': ['match', ['get', 'kind'], 'industrial', palette.industrial, 'cemetery', palette.parkDark, palette.block],
          'fill-opacity': 0.55,
        },
      },
      { id: 'landcover-grass', type: 'fill', source: BASEMAP_SOURCE, 'source-layer': 'landcover', filter: ['in', ['get', 'kind'], ['literal', ['grass', 'sport']]], paint: { 'fill-pattern': 'tex-grass' } },
      { id: 'landcover-park', type: 'fill', source: BASEMAP_SOURCE, 'source-layer': 'landcover', filter: ['==', ['get', 'kind'], 'park'], paint: { 'fill-pattern': 'tex-park' } },
      { id: 'landcover-wood', type: 'fill', source: BASEMAP_SOURCE, 'source-layer': 'landcover', filter: ['==', ['get', 'kind'], 'wood'], paint: { 'fill-pattern': 'tex-wood' } },
      { id: 'landcover-park-edge', type: 'line', source: BASEMAP_SOURCE, 'source-layer': 'landcover', filter: ['in', ['get', 'kind'], ['literal', ['park', 'wood']]], minzoom: 14, paint: { 'line-color': palette.moss, 'line-width': 1.5, 'line-dasharray': [1, 1] } },
      { id: 'water', type: 'fill', source: BASEMAP_SOURCE, 'source-layer': 'water', filter: ['==', ['geometry-type'], 'Polygon'], paint: { 'fill-pattern': 'tex-water' } },
      { id: 'waterway', type: 'line', source: BASEMAP_SOURCE, 'source-layer': 'water', filter: ['==', ['geometry-type'], 'LineString'], paint: { 'line-color': palette.waterLight, 'line-width': ['interpolate', ['linear'], ['zoom'], 12, 1, 18, 6] } },
      { id: 'rail-casing', type: 'line', source: BASEMAP_SOURCE, 'source-layer': 'railways', paint: { 'line-color': palette.roadCasing, 'line-width': ['interpolate', ['linear'], ['zoom'], 11, 2, 18, 8] } },
      { id: 'rail', type: 'line', source: BASEMAP_SOURCE, 'source-layer': 'railways', paint: { 'line-color': palette.rail, 'line-width': ['interpolate', ['linear'], ['zoom'], 11, 1, 18, 4], 'line-dasharray': [2, 1] } },
      {
        id: 'roads-path',
        type: 'line',
        source: BASEMAP_SOURCE,
        'source-layer': 'roads',
        minzoom: 15,
        filter: ['in', ['get', 'class'], ['literal', ['footway', 'path', 'cycleway', 'steps', 'track']]],
        paint: { 'line-color': palette.roadPath, 'line-width': 1.5, 'line-dasharray': [1, 1] },
      },
      {
        id: 'roads-casing',
        type: 'line',
        source: BASEMAP_SOURCE,
        'source-layer': 'roads',
        filter: ['!', ['in', ['get', 'class'], ['literal', ['footway', 'path', 'cycleway', 'steps', 'track']]]],
        layout: { 'line-cap': 'butt', 'line-join': 'miter' },
        paint: { 'line-color': palette.sidewalk, 'line-width': roadWidth(3.4, 2.4) },
      },
      {
        id: 'roads',
        type: 'line',
        source: BASEMAP_SOURCE,
        'source-layer': 'roads',
        filter: ['!', ['in', ['get', 'class'], ['literal', ['footway', 'path', 'cycleway', 'steps', 'track']]]],
        layout: { 'line-cap': 'butt', 'line-join': 'miter' },
        paint: {
          'line-color': ['match', ['get', 'class'], ['motorway', 'trunk', 'primary', 'secondary'], palette.asphaltLight, palette.asphalt],
          'line-width': roadWidth(2.4, 1.5),
        },
      },
      {
        // grietas y marcas gastadas sobre el asfalto
        id: 'roads-wear',
        type: 'line',
        source: BASEMAP_SOURCE,
        'source-layer': 'roads',
        minzoom: 16,
        filter: ['in', ['get', 'class'], ['literal', ['motorway', 'trunk', 'primary', 'secondary', 'tertiary']]],
        paint: { 'line-color': palette.roadMajor, 'line-opacity': 0.35, 'line-width': 1.2, 'line-dasharray': [3, 5] },
      },
      {
        id: 'park-trees',
        type: 'symbol',
        source: BASEMAP_SOURCE,
        'source-layer': 'landcover',
        minzoom: 15,
        filter: ['in', ['get', 'kind'], ['literal', ['park', 'wood']]],
        layout: {
          'symbol-placement': 'line',
          'symbol-spacing': 26,
          'icon-image': 'tree-b',
          'icon-allow-overlap': true,
          'icon-ignore-placement': true,
          'icon-size': ['interpolate', ['linear'], ['zoom'], 15, 0.6, 18, 1.2],
        },
      },
      {
        id: 'buildings-flat',
        type: 'fill',
        source: BASEMAP_SOURCE,
        'source-layer': 'buildings',
        maxzoom: 15,
        paint: {
          'fill-pattern': buildingPattern,
          'fill-outline-color': palette.buildingEdge,
        },
      },
      {
        id: 'buildings-3d',
        type: 'fill-extrusion',
        source: BASEMAP_SOURCE,
        'source-layer': 'buildings',
        minzoom: 15,
        paint: {
          'fill-extrusion-pattern': buildingPattern,
          'fill-extrusion-height': ['interpolate', ['linear'], ['zoom'], 15, 0, 15.6, buildingHeight],
          'fill-extrusion-opacity': 0.92,
        },
      },
      streetTrees(1, 'tree-a'),
      streetTrees(-1, 'tree-b'),
      {
        id: 'landmark-outline',
        type: 'line',
        source: BASEMAP_SOURCE,
        'source-layer': 'buildings',
        filter: ['==', ['get', 'kind'], 'landmark'],
        minzoom: 14,
        paint: { 'line-color': palette.gold, 'line-width': 1.5, 'line-opacity': 0.8 },
      },
      {
        id: 'road-labels',
        type: 'symbol',
        source: BASEMAP_SOURCE,
        'source-layer': 'roads',
        minzoom: 14,
        filter: ['has', 'name'],
        layout: { 'symbol-placement': 'line', 'text-field': ['upcase', ['get', 'name']], 'text-font': FONT_BOLD, 'text-size': 10, 'text-letter-spacing': 0.08 },
        paint: { 'text-color': palette.textDim, 'text-halo-color': palette.halo, 'text-halo-width': 1.5 },
      },
      {
        id: 'place-labels',
        type: 'symbol',
        source: BASEMAP_SOURCE,
        'source-layer': 'places',
        maxzoom: 15,
        layout: { 'text-field': ['upcase', ['get', 'name']], 'text-font': FONT_BOLD, 'text-size': ['match', ['get', 'class'], ['city', 'town'], 16, 11], 'text-letter-spacing': 0.15 },
        paint: { 'text-color': palette.gold, 'text-halo-color': palette.halo, 'text-halo-width': 2 },
      },
    ],
  };
}
