/**
 * Configuración del servidor del juego. Se fija en tiempo de build con variables EXPO_PUBLIC_*
 * (Expo las incrusta en el bundle). No hay IPs ni credenciales en el código.
 *
 * - EXPO_PUBLIC_GAME_SERVER_URL: gateway Caddy de la TASK 01 (API + teselas + fuentes).
 *   Por defecto http://localhost:8080, que funciona en emulador y en teléfono por USB
 *   después de `adb reverse tcp:8080 tcp:8080`.
 * - EXPO_PUBLIC_TILES_BASE_URL (opcional): otro origen para /tiles y /fonts (por ejemplo un CDN).
 */
export const DEFAULT_SERVER_URL = 'http://localhost:8080';
export const TILESET_PATH = '/tiles/la-plata.pmtiles';
export const GLYPHS_PATH = '/fonts/{fontstack}/{range}.pbf';

export interface ServerConfig {
  apiBaseUrl: string;
  tilesUrl: string;
  glyphsUrl: string;
}

const trimSlash = (s: string) => s.trim().replace(/\/+$/, '');

export function resolveServerConfig(env: { serverUrl?: string | undefined; tilesBaseUrl?: string | undefined }): ServerConfig {
  const api = trimSlash(env.serverUrl || DEFAULT_SERVER_URL);
  if (!/^https?:\/\//.test(api)) throw new Error(`EXPO_PUBLIC_GAME_SERVER_URL inválida: "${api}" (debe empezar con http:// o https://)`);
  const tilesBase = trimSlash(env.tilesBaseUrl || api);
  return {
    apiBaseUrl: api,
    // MapLibre Native (≥ 11.7) lee PMTiles remotas con pedidos HTTP Range: pmtiles://https://…
    tilesUrl: `pmtiles://${tilesBase}${TILESET_PATH}`,
    glyphsUrl: `${tilesBase}${GLYPHS_PATH}`,
  };
}

export const serverConfig = resolveServerConfig({
  serverUrl: process.env.EXPO_PUBLIC_GAME_SERVER_URL,
  tilesBaseUrl: process.env.EXPO_PUBLIC_TILES_BASE_URL,
});
