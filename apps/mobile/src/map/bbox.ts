/**
 * Pedidos de ubicaciones por celdas fijas de la grilla de teselas (zoom 14, ~2 km).
 * Así el servidor solo ve qué celdas mira el mapa (lo mismo que ya revelan las teselas),
 * nunca la posición exacta del jugador, y las respuestas se pueden cachear por celda.
 */
export type Bbox = [minLon: number, minLat: number, maxLon: number, maxLat: number];

export const LOCATION_GRID_ZOOM = 14;
/** Debajo de este zoom no se piden ubicaciones (igual que el admin web). */
export const MIN_LOCATION_ZOOM = 14;
/** Límite del servidor: 0,05 grados² (modules/world/src/http/routes.ts). */
export const MAX_BBOX_AREA_DEG2 = 0.05;

const lon2x = (lon: number, z: number) => Math.floor(((lon + 180) / 360) * 2 ** z);
const lat2y = (lat: number, z: number) => {
  const r = (lat * Math.PI) / 180;
  return Math.floor(((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2) * 2 ** z);
};
const x2lon = (x: number, z: number) => (x / 2 ** z) * 360 - 180;
const y2lat = (y: number, z: number) => {
  const n = Math.PI - (2 * Math.PI * y) / 2 ** z;
  return (180 / Math.PI) * Math.atan(0.5 * (Math.exp(n) - Math.exp(-n)));
};

/** Expande un bbox a los bordes de las teselas que toca, en el zoom de la grilla. */
export function snapToGrid(b: Bbox, z = LOCATION_GRID_ZOOM): Bbox {
  const x0 = lon2x(b[0], z);
  const x1 = lon2x(b[2], z) + 1;
  const y0 = lat2y(b[3], z);
  const y1 = lat2y(b[1], z) + 1;
  return [x2lon(x0, z), y2lat(y1, z), x2lon(x1, z), y2lat(y0, z)];
}

export const bboxArea = (b: Bbox) => (b[2] - b[0]) * (b[3] - b[1]);
export const bboxKey = (b: Bbox) => b.map((n) => n.toFixed(5)).join(',');

/** Bbox a pedir para la vista actual, o null si el zoom es bajo o el área supera el límite del servidor. */
export function requestBboxForView(view: Bbox, zoom: number): Bbox | null {
  if (zoom < MIN_LOCATION_ZOOM) return null;
  const snapped = snapToGrid(view);
  return bboxArea(snapped) <= MAX_BBOX_AREA_DEG2 ? snapped : null;
}
