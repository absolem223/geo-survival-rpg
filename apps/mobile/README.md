# apps/mobile — cliente Android (TASK 02)

Primer cliente móvil del juego: mapa real de La Plata con nuestras PMTiles, estilo pixel solarpunk, GPS en primer
plano y las ubicaciones ficticias de la API. Expo SDK 58, React Native 0.88 (nueva arquitectura),
`@maplibre/maplibre-react-native` 11.5.2 y TypeScript.

Qué hace la pantalla de mapa:

- Mapa base = `buildBaseStyle()` de `@game/map-style` (el mismo estilo que el admin web) sobre
  `pmtiles://<servidor>/tiles/la-plata.pmtiles`, con las fuentes de `<servidor>/fonts`.
- Ubicaciones ficticias desde `GET /api/v1/world/locations?bbox=` (desde zoom 14) y detalle desde
  `GET /api/v1/world/locations/{id}` al tocar un ícono.
- GPS solo en primer plano: explicación previa, marcador pixel art, radio de precisión, botón para centrar,
  modo "seguirme", avisos para permiso negado o bloqueado, ubicación apagada, sin señal y fuera de La Plata.
- HUD: avatar y nombre de relleno, zona actual (la ubicación de juego más cercana, calculada en el teléfono),
  estado del GPS. Navegación inferior con Mapa activo; Personaje, Inventario, Escuadras y Misiones aparecen
  deshabilitados ("PRONTO"), sin pantallas falsas.

## Privacidad

- Permisos: `ACCESS_FINE_LOCATION` y `ACCESS_COARSE_LOCATION`. `ACCESS_BACKGROUND_LOCATION` y
  `FOREGROUND_SERVICE_LOCATION` están bloqueados en `app.config.ts`.
- El GPS se escucha solo con la pantalla del mapa abierta y la app en primer plano.
- La posición no se envía al servidor ni se guarda. A la API solo le llega el bbox de celdas fijas de la grilla z14
  que muestra el mapa (`src/map/bbox.ts`). Un test lo verifica (`test/MapScreen.test.tsx`, "privacidad").

## Configuración

| Variable | Cuándo se lee | Default | Para qué |
| --- | --- | --- | --- |
| `EXPO_PUBLIC_GAME_SERVER_URL` | build (Expo la incrusta) | `http://localhost:8080` | Gateway Caddy de la TASK 01: API, teselas y fuentes |
| `EXPO_PUBLIC_TILES_BASE_URL` | build | igual al anterior | Otro origen para `/tiles` y `/fonts` (opcional) |
| `GAME_ANDROID_CLEARTEXT` | prebuild | `1` | `0` desactiva HTTP sin TLS (producción con HTTPS) |

`localhost` en el teléfono **no** es tu PC. Según dónde corra la app:

| Dónde | Configuración recomendada |
| --- | --- |
| Emulador Android | `adb reverse tcp:8080 tcp:8080` y dejar el default. Alternativa sin adb: `EXPO_PUBLIC_GAME_SERVER_URL=http://10.0.2.2:8080` |
| Teléfono por USB | Depuración USB activada, `adb reverse tcp:8080 tcp:8080` y dejar el default |
| Teléfono por Wi-Fi | `EXPO_PUBLIC_GAME_SERVER_URL=http://<IP-de-tu-PC>:8080` al compilar. El teléfono y la PC tienen que estar en la misma red, y el firewall tiene que permitir el puerto 8080 |

El backend tiene que estar levantado (`docker compose up -d` en la raíz, ver el README principal) y tener las PMTiles
generadas.

## Compilar e instalar

Requisitos: Node 22+, pnpm 10, JDK 17 o 21, Android SDK (platform 36+, build-tools, NDK 27.1.12297006; Gradle lo
instala si falta) y `ANDROID_HOME` apuntando al SDK.

```bash
pnpm install                                  # en la raíz del monorepo
cd apps/mobile
pnpm prebuild                                 # genera android/ (no se versiona)
cd android
./gradlew assembleRelease -PreactNativeArchitectures=arm64-v8a,x86_64
# APK: android/app/build/outputs/apk/release/app-release.apk (firmado con la clave de debug)
adb install -r app/build/outputs/apk/release/app-release.apk
adb reverse tcp:8080 tcp:8080
```

En Windows (PowerShell), antes de compilar:

```powershell
$env:JAVA_HOME = "E:\Android Studio\jbr"          # el JDK que trae Android Studio
$env:ANDROID_HOME = "E:\AndroidStudioSDK"
$env:Path = "$env:ANDROID_HOME\platform-tools;$env:Path"
cd apps\mobile\android
.\gradlew.bat assembleRelease -PreactNativeArchitectures=arm64-v8a,x86_64
```

Build de desarrollo con recarga en caliente (necesita Metro corriendo en la PC):
`pnpm --filter @game/mobile android` (equivale a `expo run:android`).

El APK de release incluye el JS, así que se instala y corre sin Metro. Está firmado con la clave de debug: sirve para
pruebas, no para Google Play.

## Pixel art

Los sprites (texturas, íconos de categoría, árboles y jugador) se generan desde `packages/map-style/src/pixels.ts`:

```bash
pnpm --filter @game/mobile sprites     # regenera assets/sprites/*.png, manifest.json e index.ts
pnpm --filter @game/mobile app-icon    # regenera assets/app-icon.png
```

Un test falla si los sprites empaquetados quedan desactualizados.

## Tests

```bash
pnpm --filter @game/mobile test        # Jest (jest-expo) con MapLibre y expo-location simulados
pnpm --filter @game/mobile typecheck
```

Qué cubren: carga inicial del mapa (estilo con nuestras PMTiles, centro en La Plata), conectividad con la API (URL,
errores de red, timeout, errores HTTP del contrato), permiso concedido, negado y bloqueado, ubicación apagada, GPS no
disponible, actualización de posición, seguimiento, botón de centrar, selección de una ubicación, errores de la API
con reintento y privacidad (la posición no viaja en los pedidos).

Los tests simulan el mapa nativo: no prueban el render real de MapLibre. Eso se prueba en emulador o teléfono.
