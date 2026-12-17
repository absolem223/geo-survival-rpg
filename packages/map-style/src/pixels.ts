/**
 * Pixel art generado por código: íconos de ubicaciones de juego y texturas de relleno.
 * Se definen como matrices de caracteres y se convierten a RGBA, sin archivos binarios.
 * Agregar un ícono nuevo = agregar una matriz; no hace falta tocar el estilo.
 */
import { GAME_CATEGORIES, type GameCategory } from '@game/contracts';
import { palette } from './palette';

export interface PixelImage {
  width: number;
  height: number;
  data: Uint8ClampedArray;
}

const INK: Record<string, string> = {
  k: palette.void,
  w: palette.text,
  g: palette.gold,
  G: palette.moss,
  D: palette.parkDark,
  b: palette.building,
  r: palette.danger,
  B: palette.protected,
  s: '#9c9a88',
  o: '#c98a3a',
};

const hex = (c: string): [number, number, number] => [
  parseInt(c.slice(1, 3), 16),
  parseInt(c.slice(3, 5), 16),
  parseInt(c.slice(5, 7), 16),
];

/** Dibuja una grilla de celdas (null = transparente) escalada `scale` veces, con bloques nítidos. */
export function rasterize(cells: (string | null)[][], scale: number): PixelImage {
  const h = cells.length;
  const w = cells[0]?.length ?? 0;
  const data = new Uint8ClampedArray(w * scale * h * scale * 4);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const color = cells[y]?.[x];
      if (!color) continue;
      const [r, g, b] = hex(color);
      for (let dy = 0; dy < scale; dy++) {
        for (let dx = 0; dx < scale; dx++) {
          const i = ((y * scale + dy) * w * scale + (x * scale + dx)) * 4;
          data[i] = r;
          data[i + 1] = g;
          data[i + 2] = b;
          data[i + 3] = 255;
        }
      }
    }
  }
  return { width: w * scale, height: h * scale, data };
}

/** Glifos 10×10 por categoría de juego. */
export const GLYPHS: Record<GameCategory, string[]> = {
  historic_structure: ['....gg....', '....gg....', '...ssss...', '..ssssss..', '.ssswwsss.', 'ssssssssss', 's.ss..ss.s', 's.ss..ss.s', 'ssssssssss', 'ssssssssss'],
  natural_resource_area: ['...GGGG...', '..GGGGGG..', '.GGGDGGGG.', 'GGGGGGGDGG', 'GGDGGGGGGG', '.GGGGGGGG.', '..GGbbGG..', '....bb....', '....bb....', '...bbbb...'],
  recovery_area: ['.GG....GG.', 'GGGG..GGGG', 'GGGGGGGGGG', 'GGGwGGGGGG', 'GGGGGGGGGG', '.GGGGGGGG.', '..GGGGGG..', '...GGGG...', '....GG....', '..........'],
  npc_trading_post: ['..........', 'gg........', '.gwwwwwwww', '.gwwwwwww.', '..wwwwwww.', '..wwwwww..', '..gggggg..', '..........', '..bb..bb..', '..bb..bb..'],
  transit_hub: ['..ssssss..', '.ssssssss.', '.sBBssBBs.', '.sBBssBBs.', '.ssssssss.', '.ssssssss.', '.sgssssgs.', '.ssssssss.', '..s....s..', '.s......s.'],
  knowledge_center: ['..........', 'bbbbbbbbbb', 'bwwwwbwwwb', 'bwkkwbwkwb', 'bwwwwbwwwb', 'bwkkwbwkkb', 'bwwwwbwwwb', 'bwkkwbwkwb', 'bwwwwbwwwb', 'bbbbbbbbbb'],
  landmark: ['.g........', '.gggggg...', '.gggggggg.', '.gggggg...', '.g........', '.g........', '.g........', '.g........', 'sss.......', '..........'],
  protected_zone: ['BBBBBBBBBB', 'BwwwwwwwwB', 'BwwwBBwwwB', 'BwwwBBwwwB', 'BwBBBBBBwB', '.BwwBBwwB.', '.BwwBBwwB.', '..BwwwwB..', '...BwwB...', '....BB....'],
  food_supply_point: ['..........', '..oooooo..', '.oowoowoo.', 'oooooooooo', 'oobbbbbboo', 'obbbbbbbbo', 'obbbbbbbbo', '.bbbbbbbb.', '..........', '..........'],
  materials_depot: ['bbbbbbbbbb', 'bgbbbbbbgb', 'bbgbbbbgbb', 'bbbgbbgbbb', 'bbbbggbbbb', 'bbbbggbbbb', 'bbbgbbgbbb', 'bbgbbbbgbb', 'bgbbbbbbgb', 'bbbbbbbbbb'],
  industrial_resources: ['rrrrrr....', 'rwwwwr....', 'rwwwwr.s..', 'rrrrrr..s.', 'rrrrrr..s.', 'rrrrrr..s.', 'rrrrrr..s.', 'rrrrrr.ss.', 'rrrrrr....', 'ssssssss..'],
  encounter_zone: ['..wwwwww..', '.wwwwwwww.', 'wwwwwwwwww', 'wkkwwwwkkw', 'wkkwwwwkkw', 'wwwwkkwwww', '.wwwwwwww.', '..wkwkwk..', '..wwwwww..', '..........'],
};

const BORDER_BY_KIND = { neutral: palette.moss, loot: palette.gold, combat: palette.danger } as const;

/** Ícono 14×14 celdas: insignia oscura con borde según el tipo de categoría y el glifo centrado. */
export function categoryIcon(category: GameCategory, scale = 4): PixelImage {
  const size = 14;
  const border = category === 'protected_zone' ? palette.protected : BORDER_BY_KIND[GAME_CATEGORIES[category].kind];
  const cells: (string | null)[][] = Array.from({ length: size }, (_, y) =>
    Array.from({ length: size }, (_, x) => {
      const corner = (x === 0 || x === size - 1) && (y === 0 || y === size - 1);
      if (corner) return null;
      if (x === 0 || y === 0 || x === size - 1 || y === size - 1) return border;
      return palette.halo;
    }),
  );
  GLYPHS[category].forEach((row, y) => {
    [...row].forEach((ch, x) => {
      const color = INK[ch];
      if (color) cells[y + 2]![x + 2] = color;
    });
  });
  return rasterize(cells, scale);
}

/** Generador pseudoaleatorio determinístico (las texturas salen siempre iguales). */
function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Textura de ruido de pocos colores: da el grano pixelado a parques, veredas, agua y techos. */
export function noiseTexture(base: string, specks: { color: string; p: number }[], seed: number, cells = 8, scale = 4): PixelImage {
  const rnd = mulberry32(seed);
  const grid = Array.from({ length: cells }, () =>
    Array.from({ length: cells }, () => {
      const r = rnd();
      let acc = 0;
      for (const s of specks) {
        acc += s.p;
        if (r < acc) return s.color;
      }
      return base;
    }),
  );
  return rasterize(grid, scale);
}

/** Textura de ladrillos/tejas para edificios. */
export function brickTexture(base: string, mortar: string, scale = 4): PixelImage {
  const rows = ['mmmmmmmm', 'bbbmbbbb', 'bbbmbbbb', 'mmmmmmmm', 'bmbbbbmb', 'bmbbbbmb', 'mmmmmmmm', 'bbbmbbbb'];
  return rasterize(rows.map((r) => [...r].map((c) => (c === 'm' ? mortar : base))), scale);
}

/** Chapa acanalada oxidada (techos bajos): franjas con manchas de óxido. */
export function corrugatedTexture(scale = 4): PixelImage {
  const rnd = mulberry32(71);
  const rows = Array.from({ length: 8 }, (_, y) =>
    Array.from({ length: 8 }, (_, x) => {
      const r = rnd();
      if (r < 0.12) return palette.rustDark;
      if (r < 0.2) return palette.concreteDark;
      return x % 2 === 0 ? palette.rust : y % 4 === 0 ? palette.rustDark : palette.rustLight;
    }),
  );
  return rasterize(rows, scale);
}

/** Copa de árbol vista desde arriba (12×12), con sombra; `variant` cambia forma y tono. */
const TREES: Record<'a' | 'b' | 'bush', string[]> = {
  a: ['....LLLL....', '..LLLLLLLL..', '.LLlLLLLLLL.', '.LlllLLLDLL.', 'LLllLLLLLDLL', 'LLLLLLLDLLLL', 'LLLLLLLLLDLL', '.LLLDLLLLDL.', '.LLLLLDDLLL.', '..LLLLLLLL..', '....LttL....', '.....tt.....'],
  b: ['.....LL.....', '...LLLLLL...', '..LlLLLLDL..', '.LlLLLDLLLL.', '.LLLLLLLLDL.', 'LLlLLLDLLLLL', 'LLLLLLLLDLLL', '.LLDLLLLLLL.', '..LLLLDLLL..', '...LLLLLL...', '.....tt.....', '.....tt.....'],
  bush: ['............', '............', '............', '...LLfLL....', '..LlLLLLL...', '.LlLLLfLLL..', '.LLLLLLLDL..', '.LLfLLLDLL..', '..LLDLLLL...', '...LLLLL....', '............', '............'],
};
const TREE_INK: Record<string, string> = { L: palette.leaf, l: palette.leafLight, D: palette.leafDark, t: palette.trunk, f: palette.flower };

export function treeSprite(variant: keyof typeof TREES, scale = 3): PixelImage {
  return rasterize(TREES[variant].map((row) => [...row].map((ch) => TREE_INK[ch] ?? null)), scale);
}

/** Todas las imágenes del estilo base (rellenos y decoración). El admin y la app las registran por id. */
export const TEXTURES = {
  'tex-ground': () =>
    noiseTexture(palette.ground, [{ color: palette.blockEdge, p: 0.12 }, { color: palette.parkDark, p: 0.12 }, { color: palette.block, p: 0.08 }], 11),
  'tex-park': () => noiseTexture(palette.park, [{ color: palette.moss, p: 0.14 }, { color: palette.parkDark, p: 0.16 }], 23),
  'tex-wood': () => noiseTexture(palette.wood, [{ color: palette.parkDark, p: 0.3 }, { color: palette.park, p: 0.1 }], 37),
  'tex-grass': () => noiseTexture(palette.grass, [{ color: palette.moss, p: 0.12 }, { color: palette.park, p: 0.12 }], 41),
  'tex-water': () => noiseTexture(palette.water, [{ color: palette.waterLight, p: 0.08 }], 53),
  'tex-building': () => brickTexture(palette.building, palette.buildingEdge),
  'tex-landmark': () => brickTexture(palette.landmark, palette.buildingEdge),
  'tex-roof-rust': () => corrugatedTexture(),
  'tex-concrete': () =>
    noiseTexture(palette.concrete, [{ color: palette.concreteDark, p: 0.16 }, { color: palette.concreteLight, p: 0.1 }, { color: palette.leaf, p: 0.07 }], 83),
  'tree-a': () => treeSprite('a'),
  'tree-b': () => treeSprite('b'),
  'bush': () => treeSprite('bush'),
} as const;

export const iconId = (category: GameCategory) => `icon-${category}`;

/**
 * Sprite del jugador (vista cenital estilizada): sobreviviente con capucha oliva y bufanda dorada.
 * Se usa como marcador de la posición GPS local; nunca representa a otros jugadores.
 */
export const PLAYER_SPRITE = [
  '....kkkk....',
  '...kGGGGk...',
  '..kGGGGGGk..',
  '..kGwwwwGk..',
  '..kwkwwkwk..',
  '..kwwwwwwk..',
  '...kggggk...',
  '..kbggggbk..',
  '.kbbbggbbbk.',
  '.kbbbbbbbbk.',
  '..kbbkkbbk..',
  '...kk..kk...',
];

export function playerIcon(scale = 4): PixelImage {
  return rasterize(
    PLAYER_SPRITE.map((row) => [...row].map((ch) => INK[ch] ?? null)),
    scale,
  );
}

export const PLAYER_ICON_ID = 'player';
