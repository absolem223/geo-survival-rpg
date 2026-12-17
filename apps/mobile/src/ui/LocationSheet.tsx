import { CONDITIONS, GAME_CATEGORIES, RISK_LEVELS, VEGETATION_LEVELS, type LocationDetail } from '@game/contracts';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { distanceMeters } from '../map/geo';
import { mono, palette, pixel, RISK_COLORS } from '../theme/theme';
import { PixelButton } from './PixelButton';
import { Sprite } from './Sprite';

export type DetailState =
  | { status: 'loading'; id: string }
  | { status: 'error'; id: string; message: string }
  | { status: 'ready'; id: string; detail: LocationDetail };

interface Props {
  state: DetailState;
  player: [number, number] | null;
  onClose: () => void;
  onRetry: () => void;
}

const Row = ({ label, value, color }: { label: string; value: string; color?: string }) => (
  <View style={styles.row}>
    <Text style={styles.rowLabel}>{label}</Text>
    <Text style={[styles.rowValue, color ? { color } : null]}>{value}</Text>
  </View>
);

/** Panel inferior con la información de una ubicación, tal como la devuelve GET /locations/{id}. */
export function LocationSheet({ state, player, onClose, onRetry }: Props) {
  return (
    <View style={[pixel.panel, pixel.shadow, styles.sheet]} testID="location-sheet">
      <Pressable onPress={onClose} accessibilityRole="button" accessibilityLabel="Cerrar" style={styles.close} testID="sheet-close" hitSlop={10}>
        <Text style={styles.closeText}>✕</Text>
      </Pressable>
      {state.status === 'loading' ? (
        <View style={styles.center}>
          <ActivityIndicator color={palette.gold} />
          <Text style={pixel.label}>CARGANDO…</Text>
        </View>
      ) : state.status === 'error' ? (
        <View style={styles.center} testID="sheet-error">
          <Text style={[pixel.text, { color: palette.danger }]}>{state.message}</Text>
          <PixelButton label="REINTENTAR" onPress={onRetry} accessibilityLabel="Reintentar" testID="sheet-retry" />
        </View>
      ) : (
        <Detail detail={state.detail} player={player} />
      )}
    </View>
  );
}

function Detail({ detail, player }: { detail: LocationDetail; player: [number, number] | null }) {
  const { fiction, original, safety } = detail;
  const dist = player ? distanceMeters(player, detail.geometry.coordinates) : null;
  return (
    <ScrollView style={{ maxHeight: 320 }} contentContainerStyle={{ gap: 6 }}>
      <View style={styles.head}>
        <Sprite id={`icon-${fiction.category}`} size={36} />
        <View style={{ flex: 1 }}>
          <Text style={pixel.label}>{GAME_CATEGORIES[fiction.category].label.toUpperCase()}</Text>
          <Text style={pixel.title} testID="sheet-title">
            {fiction.name}
          </Text>
        </View>
      </View>
      {safety.sensitive ? (
        <View style={styles.protectedBox} testID="sheet-sensitive">
          <Text style={[pixel.text, { color: palette.text }]}>
            Lugar sensible · {safety.sensitiveReason}. Zona protegida: no es de saqueo ni de combate.
          </Text>
        </View>
      ) : null}
      <View style={styles.stats}>
        <Row label="ESTADO" value={CONDITIONS[fiction.condition]} />
        <Row label="VEGETACIÓN" value={VEGETATION_LEVELS[fiction.vegetation]} />
        <Row label="RIESGO" value={RISK_LEVELS[fiction.risk]} color={RISK_COLORS[fiction.risk]} />
        {dist !== null ? <Row label="DISTANCIA" value={dist < 1000 ? `${Math.round(dist)} m` : `${(dist / 1000).toFixed(1)} km`} /> : null}
        <Row label="ACCESO" value={safety.publicAccess ? 'Desde espacio público' : 'Sin acceso público'} />
      </View>
      <Text style={[pixel.label, { color: palette.moss, marginTop: 4 }]}>MUNDO REAL (OPENSTREETMAP)</Text>
      <Row label="NOMBRE" value={original.name ?? 'Sin nombre en OSM'} />
      <Row label="TIPO OSM" value={original.category} />
      <Row label="REFERENCIA" value={`${original.osmType}/${original.osmId}`} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  sheet: { padding: 12, paddingTop: 10 },
  close: { position: 'absolute', right: 6, top: 4, zIndex: 2, padding: 6 },
  closeText: { fontFamily: mono, color: palette.textDim, fontSize: 16 },
  center: { alignItems: 'center', gap: 10, paddingVertical: 16 },
  head: { flexDirection: 'row', gap: 10, alignItems: 'center', paddingRight: 28 },
  protectedBox: { borderWidth: 2, borderColor: palette.protected, padding: 8, backgroundColor: '#18232a' },
  stats: { borderTopWidth: 2, borderBottomWidth: 2, borderColor: palette.roadCasing, paddingVertical: 4 },
  row: { flexDirection: 'row', justifyContent: 'space-between', gap: 12, paddingVertical: 2 },
  rowLabel: { fontFamily: mono, color: palette.textDim, fontSize: 11, letterSpacing: 1 },
  rowValue: { fontFamily: mono, color: palette.text, fontSize: 12, flexShrink: 1, textAlign: 'right' },
});
