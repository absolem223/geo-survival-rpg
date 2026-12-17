import { GAME_CATEGORY_IDS } from '@game/contracts';
import { describe, expect, it } from 'vitest';
import { categoryIcon, GLYPHS, TEXTURES } from '../src/pixels';

describe('pixel art', () => {
  it('cada categoría de juego tiene un glifo de 10×10', () => {
    for (const c of GAME_CATEGORY_IDS) {
      expect(GLYPHS[c], c).toHaveLength(10);
      for (const row of GLYPHS[c]) expect(row, c).toHaveLength(10);
    }
  });
  it('los íconos se rasterizan con el tamaño esperado', () => {
    const img = categoryIcon('historic_structure', 4);
    expect(img.width).toBe(56);
    expect(img.data.length).toBe(56 * 56 * 4);
  });
  it('las texturas son determinísticas', () => {
    expect(TEXTURES['tex-park']().data).toEqual(TEXTURES['tex-park']().data);
  });
});
