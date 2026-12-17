import type { ExpoConfig } from 'expo/config';

/**
 * Configuración nativa de la app (Expo prebuild). Las URLs del servidor NO van acá:
 * se leen en tiempo de build desde EXPO_PUBLIC_GAME_SERVER_URL (ver src/config.ts y README).
 */
const VOID = '#16170f';

const config: ExpoConfig = {
  name: 'UM · La Plata',
  slug: 'geo-survival-rpg',
  version: '0.1.0',
  orientation: 'portrait',
  backgroundColor: VOID,
  icon: './assets/app-icon.png',
  android: {
    package: 'dev.geosurvival.rpg',
    adaptiveIcon: { foregroundImage: './assets/app-icon.png', backgroundColor: VOID },
    // Solo ubicación en primer plano. La de segundo plano se bloquea explícitamente por si alguna
    // dependencia la declarara en su manifest.
    permissions: ['android.permission.ACCESS_FINE_LOCATION', 'android.permission.ACCESS_COARSE_LOCATION'],
    blockedPermissions: [
      'android.permission.ACCESS_BACKGROUND_LOCATION',
      'android.permission.FOREGROUND_SERVICE_LOCATION',
      // No los necesitamos y los agregan dependencias por defecto.
      'android.permission.SYSTEM_ALERT_WINDOW',
      'android.permission.READ_EXTERNAL_STORAGE',
      'android.permission.WRITE_EXTERNAL_STORAGE',
    ],
  },
  plugins: [
    [
      'expo-location',
      {
        locationWhenInUsePermission: 'El juego usa tu ubicación solo en el dispositivo, para mostrarte en el mapa de La Plata.',
        isAndroidBackgroundLocationEnabled: false,
        isAndroidForegroundServiceEnabled: false,
      },
    ],
    '@maplibre/maplibre-react-native',
    // Prototipo: muestra en el teléfono el último error que cerró la app (ver plugins/with-crash-report.js).
    './plugins/with-crash-report',
    [
      'expo-build-properties',
      {
        // Desarrollo: el backend local se sirve por HTTP (Caddy en :8080). En producción va HTTPS
        // y esto se apaga con GAME_ANDROID_CLEARTEXT=0.
        android: {
          usesCleartextTraffic: process.env.GAME_ANDROID_CLEARTEXT !== '0',
          // Sin R8 en el prototipo: descartar que el ofuscado rompa clases nativas (JNI) de MapLibre o RN.
          enableMinifyInReleaseBuilds: false,
          enableShrinkResourcesInReleaseBuilds: false,
        },
      },
    ],
  ],
};

export default config;
