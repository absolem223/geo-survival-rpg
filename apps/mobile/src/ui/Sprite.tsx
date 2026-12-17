import { Image, type ImageStyle, type StyleProp } from 'react-native';
import { SPRITES } from '../../assets/sprites';

/** Muestra uno de los sprites pixel art exportados de @game/map-style. */
export function Sprite({ id, size, style }: { id: keyof typeof SPRITES; size: number; style?: StyleProp<ImageStyle> }) {
  return <Image source={SPRITES[id]} style={[{ width: size, height: size }, style]} resizeMode="stretch" fadeDuration={0} />;
}
