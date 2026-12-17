import { inflateSync, deflateSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import { encodePng } from '../src/png';
import { playerIcon, PLAYER_SPRITE } from '../src/pixels';

describe('encodePng', () => {
  it('genera un PNG válido con los píxeles originales', () => {
    const img = playerIcon(2);
    const png = encodePng(img, (raw) => deflateSync(raw));
    expect([...png.subarray(0, 8)]).toEqual([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    const view = new DataView(png.buffer);
    expect(view.getUint32(16)).toBe(img.width);
    expect(view.getUint32(20)).toBe(img.height);
    // IDAT empieza después de firma (8) + IHDR (25)
    const idatLen = view.getUint32(33);
    const raw = inflateSync(png.subarray(41, 41 + idatLen));
    const stride = img.width * 4;
    for (let y = 0; y < img.height; y++) {
      expect(raw[y * (stride + 1)]).toBe(0);
      expect([...raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1))]).toEqual([...img.data.subarray(y * stride, (y + 1) * stride)]);
    }
  });
});

describe('playerIcon', () => {
  it('es cuadrado, con transparencia en las esquinas', () => {
    expect(PLAYER_SPRITE.every((r) => r.length === PLAYER_SPRITE.length)).toBe(true);
    const img = playerIcon(1);
    expect(img.width).toBe(12);
    expect(img.data[3]).toBe(0);
  });
});
