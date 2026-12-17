import { StyleSheet, Text, View } from 'react-native';
import { mono, palette, pixel } from '../theme/theme';
import { PixelButton } from './PixelButton';

interface Props {
  canLocate: boolean;
  following: boolean;
  onRecenter: () => void;
  onToggleFollow: () => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
}

const Glyph = ({ t }: { t: string }) => <Text style={styles.glyph}>{t}</Text>;

export function MapControls({ canLocate, following, onRecenter, onToggleFollow, onZoomIn, onZoomOut }: Props) {
  return (
    <View style={styles.col} pointerEvents="box-none">
      <PixelButton style={pixel.shadow} icon={<Glyph t="+" />} onPress={onZoomIn} accessibilityLabel="Acercar" testID="zoom-in" />
      <PixelButton style={pixel.shadow} icon={<Glyph t="−" />} onPress={onZoomOut} accessibilityLabel="Alejar" testID="zoom-out" />
      <View style={{ height: 10 }} />
      <PixelButton style={pixel.shadow} icon={<Glyph t="◎" />} onPress={onRecenter} disabled={!canLocate} accessibilityLabel="Centrar en mi posición" testID="recenter" />
      <PixelButton style={pixel.shadow} icon={<Glyph t="➤" />} onPress={onToggleFollow} active={following} disabled={!canLocate} accessibilityLabel={following ? 'Dejar de seguirme' : 'Seguirme'} testID="follow" />
    </View>
  );
}

const styles = StyleSheet.create({
  col: { gap: 6, alignItems: 'flex-end' },
  glyph: { fontFamily: mono, color: palette.gold, fontSize: 22, lineHeight: 24, fontWeight: 'bold' },
});
