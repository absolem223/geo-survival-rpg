/**
 * Exporta el pixel art del estilo (texturas, íconos de categoría y jugador) como PNG.
 * Lo usa la app móvil: MapLibre Native necesita imágenes empaquetadas, no las genera en runtime
 * como el admin web (`styleimagemissing`). Las imágenes salen de las mismas matrices de `pixels.ts`.
 *
 *   pnpm --filter @game/map-style sprites <directorio-destino>
 *
 * Escribe `<id>@2x.png` (densidad 2, igual que `pixelRatio: 2` en la web), `manifest.json` e `index.ts`
 * (mapa id → require() para React Native / Metro, que resuelve `<id>.png` a la variante @2x).
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { deflateSync } from 'node:zlib';
import { GAME_CATEGORIES, type GameCategory } from '@game/contracts';
import { categoryIcon, iconId, playerIcon, PLAYER_ICON_ID, TEXTURES, type PixelImage } from '../src/pixels';
import { encodePng } from '../src/png';

const out = resolve(process.argv[2] ?? 'sprites');
mkdirSync(out, { recursive: true });

const images: Record<string, PixelImage> = {};
for (const [id, make] of Object.entries(TEXTURES)) images[id] = make();
for (const c of Object.keys(GAME_CATEGORIES) as GameCategory[]) images[iconId(c)] = categoryIcon(c);
images[PLAYER_ICON_ID] = playerIcon();

for (const [id, img] of Object.entries(images)) {
  writeFileSync(join(out, `${id}@2x.png`), encodePng(img, (raw) => deflateSync(raw, { level: 9 })));
}
const ids = Object.keys(images).sort();
writeFileSync(join(out, 'manifest.json'), JSON.stringify(ids, null, 2) + '\n');
writeFileSync(
  join(out, 'index.ts'),
  '// Generado por packages/map-style/scripts/export-sprites.ts — no editar a mano.\n' +
    'export const SPRITES = {\n' +
    ids.map((id) => `  '${id}': require('./${id}.png'),`).join('\n') +
    '\n} as const;\n',
);
console.log(`${Object.keys(images).length} sprites → ${out}`);
