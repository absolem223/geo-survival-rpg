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
          <View style={[styles.glyphOuter, { borderColor: item.enabled ? palette.gold : palette.roadPath }]}>
            <View style={[styles.glyphInner, { backgroundColor: item.enabled ? palette.gold : palette.roadPath }]} />
          </View>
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
  item: { flex: 1, alignItems: 'center', paddingVertical: 5, gap: 3 },
  selected: { borderTopWidth: 3, borderTopColor: palette.gold, backgroundColor: '#262514', marginTop: -8, paddingTop: 10 },
  disabled: { opacity: 0.6 },
  glyphOuter: { width: 12, height: 12, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  glyphInner: { width: 6, height: 6 },
  label: { fontFamily: mono, fontSize: 10, color: palette.textDim, letterSpacing: 0.5 },
  labelOn: { color: palette.gold, fontWeight: 'bold' },
  soon: { fontFamily: mono, fontSize: 8, color: palette.textDim },
});
