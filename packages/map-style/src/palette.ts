/**
 * Paleta solarpunk postapocalíptica (referencia: mockup pixel art del GDD).
 * Verdes oscuros, oliva, marrones terrosos y dorado apagado. Todo el estilo sale de estos tokens.
 */
export const palette = {
  void: '#16170f',
  ground: '#2b2c20',
  block: '#35362a',
  blockEdge: '#24251b',
  industrial: '#3a3226',
  park: '#3d5a2a',
  parkDark: '#2c4420',
  wood: '#2a4220',
  grass: '#4b6a31',
  moss: '#6f8f3c',
  water: '#22403f',
  waterLight: '#35605a',
  building: '#5b4a39',
  buildingTop: '#6e5a44',
  buildingEdge: '#211a12',
  landmark: '#7b4632',
  landmarkTop: '#94583d',
  roadMajor: '#b9a77a',
  roadMinor: '#8c8166',
  roadPath: '#6f6a52',
  roadCasing: '#1b1a13',
  rail: '#7d6b52',
  gold: '#c9a640',
  goldDim: '#8f7a3a',
  text: '#ecdfb8',
  textDim: '#b9ad8a',
  halo: '#14140e',
  danger: '#b5452f',
  safe: '#6fa84a',
  protected: '#5d8fb0',
} as const;

export type PaletteKey = keyof typeof palette;
