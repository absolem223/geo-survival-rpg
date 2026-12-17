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
  const statusColor = ok ? palette.safe : weak ? palette.gold : palette.danger;
  return (
    <View style={[pixel.panel, pixel.shadow, styles.bar]} testID="top-hud">
      <View style={styles.avatar}>
        <Sprite id="player" size={38} />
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
        <View style={[styles.gpsBadge, { borderColor: statusColor }]}>
          <View style={[styles.dot, { backgroundColor: statusColor }]} />
          <Text style={[styles.gpsText, { color: statusColor }]} testID="gps-status">
            {weak ? 'SEÑAL DÉBIL' : GPS_LABEL[location.status]}
          </Text>
        </View>
        {location.status === 'tracking' && acc != null ? <Text style={styles.acc}>±{Math.round(acc)} m</Text> : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', alignItems: 'center', padding: 8, gap: 10 },
  avatar: { width: 46, height: 46, borderWidth: 2, borderColor: palette.gold, backgroundColor: palette.park, alignItems: 'center', justifyContent: 'center' },
  info: { flex: 1, minWidth: 0, gap: 2 },
  name: { fontFamily: mono, color: palette.gold, fontWeight: 'bold', fontSize: 13, letterSpacing: 1 },
  zone: { fontFamily: mono, color: palette.text, fontSize: 13 },
  gps: { alignItems: 'flex-end', gap: 3 },
  gpsBadge: { flexDirection: 'row', alignItems: 'center', gap: 5, borderWidth: 1, paddingHorizontal: 6, paddingVertical: 2, backgroundColor: '#14150e' },
  dot: { width: 7, height: 7 },
  gpsText: { fontFamily: mono, fontSize: 10, fontWeight: 'bold', letterSpacing: 0.8 },
  acc: { fontFamily: mono, color: palette.text, fontSize: 10 },
});
