import { palette } from '@game/map-style';
import { Platform, StyleSheet } from 'react-native';

export { palette };

/** Tipografía del HUD: monoespaciada, igual que los títulos del admin web. */
export const mono = Platform.select({ android: 'monospace', default: 'Courier' });

/** Bloque "pixel": bordes duros de 2 px, sin redondeo, con sombra dura desplazada. */
export const pixel = StyleSheet.create({
  panel: {
    backgroundColor: palette.halo,
    borderColor: palette.goldDim,
    borderWidth: 2,
    borderRadius: 0,
  },
  shadow: {
    shadowColor: '#000',
    shadowOffset: { width: 3, height: 3 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 0,
  },
  label: { fontFamily: mono, color: palette.textDim, fontSize: 11, letterSpacing: 1 },
  title: { fontFamily: mono, color: palette.gold, fontSize: 16, fontWeight: 'bold' },
  text: { fontFamily: mono, color: palette.text, fontSize: 13 },
});

export const RISK_COLORS = {
  low: palette.safe,
  medium: palette.gold,
  high: '#c98a3a',
  extreme: palette.danger,
} as const;
