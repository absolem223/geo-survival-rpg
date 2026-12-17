import { validateStyleMin } from '@maplibre/maplibre-gl-style-spec';
import { describe, expect, it } from 'vitest';
import { buildBaseStyle, TEXTURES } from '../src';

const style = buildBaseStyle({ tilesUrl: 'pmtiles://http://localhost:8080/tiles/la-plata.pmtiles', glyphsUrl: 'http://localhost:8080/fonts/{fontstack}/{range}.pbf' });

describe('buildBaseStyle', () => {
  it('es un estilo MapLibre válido', () => {
    expect(validateStyleMin(style)).toEqual([]);
  });

  it('solo referencia imágenes que existen en TEXTURES', () => {
    const json = JSON.stringify(style.layers);
    const used = new Set([...json.matchAll(/"((?:tex|tree)-[a-z-]+|bush)"/g)].map((m) => m[1]!));
    for (const id of used) expect(Object.keys(TEXTURES)).toContain(id);
  });

  it('usa nuestra fuente PMTiles y no servidores públicos', () => {
    expect(JSON.stringify(style.sources)).toContain('pmtiles://http://localhost:8080/tiles/la-plata.pmtiles');
    expect(JSON.stringify(style)).not.toMatch(/tile\.openstreetmap\.org|demotiles/);
  });
});
