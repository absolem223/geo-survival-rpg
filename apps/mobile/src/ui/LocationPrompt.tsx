import { StyleSheet, Text, View } from 'react-native';
import type { LocationState } from '../location/locationState';
import { palette, pixel } from '../theme/theme';
import { PixelButton } from './PixelButton';

interface Props {
  state: LocationState;
  onRequest: () => void;
  onSkip: () => void;
  onEnableServices: () => void;
  onOpenSettings: () => void;
}

/**
 * Explicación previa al permiso y avisos de GPS. Se muestra antes del diálogo del sistema
 * (Android recomienda explicar para qué se usa la ubicación) y cuando algo falla.
 */
export function LocationPrompt({ state, onRequest, onSkip, onEnableServices, onOpenSettings }: Props) {
  switch (state.status) {
    case 'idle':
    case 'requesting':
      return (
        <View style={[pixel.panel, pixel.shadow, styles.card]} testID="permission-rationale">
          <Text style={pixel.title}>TU POSICIÓN EN EL MUNDO</Text>
          <Text style={pixel.text}>
            Para verte en el mapa de La Plata el juego necesita tu ubicación mientras la app está abierta.
          </Text>
          <Text style={[pixel.text, styles.small]}>
            • Solo en primer plano: no se usa con la app cerrada.{'\n'}• Se procesa en el teléfono: no se envía al servidor ni se guarda.{'\n'}• Otros jugadores no ven tu posición.
          </Text>
          <View style={styles.actions}>
            <PixelButton label="ACTIVAR UBICACIÓN" variant="primary" onPress={onRequest} disabled={state.status === 'requesting'} accessibilityLabel="Activar ubicación" testID="grant-location" />
            <PixelButton label="AHORA NO" onPress={onSkip} accessibilityLabel="Explorar sin ubicación" testID="skip-location" />
          </View>
        </View>
      );
    case 'blocked':
      return (
        <Banner testID="banner-blocked" text="Sin permiso de ubicación. Podés activarlo en Ajustes › Permisos › Ubicación." action="AJUSTES" onAction={onOpenSettings} />
      );
    case 'denied':
      return <Banner testID="banner-denied" text="Explorando sin GPS. El mapa funciona igual." action="ACTIVAR" onAction={onRequest} />;
    case 'services_off':
      return <Banner testID="banner-services-off" text="La ubicación del teléfono está apagada." action="ENCENDER" onAction={onEnableServices} />;
    case 'unavailable':
      return <Banner testID="banner-unavailable" text={state.message ?? 'Sin señal GPS. Probá al aire libre.'} />;
    default:
      return null;
  }
}

function Banner({ text, action, onAction, testID }: { text: string; action?: string; onAction?: () => void; testID: string }) {
  return (
    <View style={[pixel.panel, styles.banner]} testID={testID}>
      <Text style={[pixel.text, { flex: 1 }]}>{text}</Text>
      {action && onAction ? <PixelButton label={action} onPress={onAction} accessibilityLabel={action} testID={`${testID}-action`} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { padding: 14, gap: 10 },
  small: { color: palette.textDim, fontSize: 12, lineHeight: 18 },
  actions: { flexDirection: 'row', gap: 10, flexWrap: 'wrap' },
  banner: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 8, borderColor: palette.danger },
});
