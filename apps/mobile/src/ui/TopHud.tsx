import { StyleSheet, Text, View } from 'react-native';
import type { LocationState } from '../location/locationState';
import { mono, palette, pixel } from '../theme/theme';
import { Sprite } from './Sprite';

const GPS_LABEL: Record<LocationState['status'], string> = {
  idle: 'GPS APAGADO',
  requesting: 'PIDIENDO PERMISO',
  denied: 'SIN GPS',
  blocked: 'SIN PERMISO',
  services_off: 'UBICACIÓN APAGADA',
  searching: 'BUSCANDO SEÑAL',
  tracking: 'GPS ACTIVO',
  unavailable: 'SIN SEÑAL',
};

export function TopHud({ zone, location }: { zone: string; location: LocationState }) {
  const ok = location.status === 'tracking' && !location.degraded;
  const weak = location.status === 'tracking' && location.degraded;
  const acc = location.fix?.accuracy;
  return (
    <View style={[pixel.panel, styles.bar]} testID="top-hud">
      <View style={styles.avatar}>
        <Sprite id="player" size={36} />
      </View>
      <View style={styles.info}>
        <Text style={styles.name} numberOfLines={1}>
          SOBREVIVIENTE
        </Text>
        <Text style={styles.zone} numberOfLines={1} testID="zone-label">
          {zone}
        </Text>
      </View>
      <View style={styles.gps} accessibilityLabel={`Estado del GPS: ${GPS_LABEL[location.status]}`}>
        <View style={[styles.dot, { backgroundColor: ok ? palette.safe : weak ? palette.gold : palette.danger }]} />
        <Text style={styles.gpsText} testID="gps-status">
          {weak ? 'SEÑAL DÉBIL' : GPS_LABEL[location.status]}
        </Text>
        {location.status === 'tracking' && acc != null ? <Text style={styles.acc}>±{Math.round(acc)} m</Text> : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', alignItems: 'center', padding: 6, gap: 8 },
  avatar: { width: 44, height: 44, borderWidth: 2, borderColor: palette.gold, backgroundColor: palette.park, alignItems: 'center', justifyContent: 'center' },
  info: { flex: 1, minWidth: 0 },
  name: { fontFamily: mono, color: palette.gold, fontWeight: 'bold', fontSize: 13, letterSpacing: 1 },
  zone: { fontFamily: mono, color: palette.text, fontSize: 12 },
  gps: { alignItems: 'flex-end' },
  dot: { width: 8, height: 8, marginBottom: 2 },
  gpsText: { fontFamily: mono, color: palette.textDim, fontSize: 10, letterSpacing: 1 },
  acc: { fontFamily: mono, color: palette.textDim, fontSize: 10 },
});
