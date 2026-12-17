/** Genera assets/app-icon.png (1024×1024) a partir del sprite del jugador de @game/map-style. */
import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { deflateSync } from 'node:zlib';
import { encodePng, palette, PLAYER_SPRITE, rasterize } from '@game/map-style';

const INK: Record<string, string> = { k: palette.void, w: palette.text, g: palette.gold, G: palette.moss, b: palette.building };
const N = 32; // grilla de 32 celdas × 32 px = 1024 px
const cells: (string | null)[][] = Array.from({ length: N }, (_, y) =>
  Array.from({ length: N }, (_, x) => ((x + y) % 7 === 0 ? palette.parkDark : palette.park)),
);
// marco dorado
for (let i = 0; i < N; i++) for (const j of [0, 1, N - 2, N - 1]) { cells[i]![j] = palette.goldDim; cells[j]![i] = palette.goldDim; }
// sprite 12×12 escalado ×2 y centrado
const off = (N - 24) / 2;
PLAYER_SPRITE.forEach((row, y) =>
  [...row].forEach((ch, x) => {
    const c = INK[ch];
    if (!c) return;
    for (let dy = 0; dy < 2; dy++) for (let dx = 0; dx < 2; dx++) cells[off + y * 2 + dy]![off + x * 2 + dx] = c;
  }),
);
writeFileSync(join(dirname(fileURLToPath(import.meta.url)), '..', 'assets', 'app-icon.png'), encodePng(rasterize(cells, 32), (r) => deflateSync(r, { level: 9 })));
console.log('assets/app-icon.png');
