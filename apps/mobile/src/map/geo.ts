import type { LocationCollection } from '@game/contracts';

/** Bbox del mundo del juego (LA_PLATA_BBOX de la TASK 01). */
export const LA_PLATA_BBOX = [-58.2, -35.2, -57.78, -34.82] as const;
/** Centro inicial sin GPS: Plaza Moreno, eje del trazado fundacional. */
export const LA_PLATA_CENTER: [number, number] = [-57.9545, -34.9215];

const R = 6_371_008.8;
const rad = (d: number) => (d * Math.PI) / 180;

export function distanceMeters(a: [number, number], b: [number, number]): number {
  const dLat = rad(b[1] - a[1]);
  const dLon = rad(b[0] - a[0]);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a[1])) * Math.cos(rad(b[1])) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

export const insideLaPlata = ([lon, lat]: [number, number]) =>
  lon >= LA_PLATA_BBOX[0] && lon <= LA_PLATA_BBOX[2] && lat >= LA_PLATA_BBOX[1] && lat <= LA_PLATA_BBOX[3];

/** Polígono aproximado de un círculo de `meters` alrededor de un punto (para el radio de precisión). */
export function circlePolygon(center: [number, number], meters: number, steps = 48): GeoJSON.Feature<GeoJSON.Polygon> {
  const [lon, lat] = center;
  const dLat = (meters / R) * (180 / Math.PI);
  const dLon = dLat / Math.cos(rad(lat));
  const ring: [number, number][] = [];
  for (let i = 0; i <= steps; i++) {
    const t = (i / steps) * 2 * Math.PI;
    ring.push([lon + dLon * Math.cos(t), lat + dLat * Math.sin(t)]);
  }
  return { type: 'Feature', properties: {}, geometry: { type: 'Polygon', coordinates: [ring] } };
}

/** Ubicación de juego más cercana dentro de `maxMeters` (se calcula en el teléfono, no en el servidor). */
export function nearestLocation(
  at: [number, number],
  features: LocationCollection['features'],
  maxMeters: number,
): LocationCollection['features'][number] | null {
  let best: LocationCollection['features'][number] | null = null;
  let bestD = maxMeters;
  for (const f of features) {
    const d = distanceMeters(at, f.geometry.coordinates);
    if (d <= bestD) {
      best = f;
      bestD = d;
    }
  }
  return best;
}
