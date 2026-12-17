import { StyleSheet, Text, View } from 'react-native';
import { mono, palette } from '../theme/theme';

/** Solo "Mapa" funciona en la TASK 02. El resto se muestra deshabilitado, sin pantallas falsas. */
export const NAV_ITEMS = [
  { id: 'map', label: 'MAPA', enabled: true },
  { id: 'character', label: 'PERSONAJE', enabled: false },
  { id: 'inventory', label: 'INVENTARIO', enabled: false },
  { id: 'squads', label: 'ESCUADRAS', enabled: false },
  { id: 'missions', label: 'MISIONES', enabled: false },
] as const;

export function BottomNav({ bottomInset }: { bottomInset: number }) {
  return (
    <View style={[styles.bar, { paddingBottom: Math.max(bottomInset, 6) }]} testID="bottom-nav" accessibilityRole="tablist">
      {NAV_ITEMS.map((item) => (
        <View
          key={item.id}
          testID={`nav-${item.id}`}
          accessibilityRole="tab"
          accessibilityLabel={item.enabled ? item.label : `${item.label} (próximamente)`}
          accessibilityState={{ selected: item.id === 'map', disabled: !item.enabled }}
          style={[styles.item, item.id === 'map' && styles.selected, !item.enabled && styles.disabled]}
        >
          <View style={[styles.glyph, { backgroundColor: item.enabled ? palette.gold : palette.roadPath }]} />
          <Text style={[styles.label, item.enabled && styles.labelOn]} numberOfLines={1} adjustsFontSizeToFit>
            {item.label}
          </Text>
          {!item.enabled ? <Text style={styles.soon}>PRONTO</Text> : null}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', backgroundColor: palette.void, borderTopWidth: 2, borderTopColor: palette.goldDim, paddingTop: 6 },
  item: { flex: 1, alignItems: 'center', paddingVertical: 4, gap: 3 },
  selected: { borderTopWidth: 2, borderTopColor: palette.gold, marginTop: -8, paddingTop: 10 },
  disabled: { opacity: 0.45 },
  glyph: { width: 10, height: 10 },
  label: { fontFamily: mono, fontSize: 9, color: palette.textDim, letterSpacing: 0.5 },
  labelOn: { color: palette.gold, fontWeight: 'bold' },
  soon: { fontFamily: mono, fontSize: 7, color: palette.roadMinor },
});
