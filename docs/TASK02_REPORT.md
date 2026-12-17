# TASK 02 — Informe técnico: cliente Android (`apps/mobile`)

Fecha: 2026-12-17. Rama `task-02-mobile-map`.

## Qué se implementó

- **App móvil** (`apps/mobile`): Expo SDK 58, React Native 0.88 (nueva arquitectura), `@maplibre/maplibre-react-native` 11.5.2 y TypeScript estricto.
- **Mapa y estilo compartido**: usa `buildBaseStyle()` de `@game/map-style` sobre `pmtiles://<servidor>/tiles/la-plata.pmtiles` y fuentes propias en `<servidor>/fonts`, con edificios 3D, arbolado de vereda y sprites pixel art generados (`assets/sprites/`).
- **Ubicaciones y detalle**: consulta `GET /api/v1/world/locations?bbox=` por celdas fijas de la grilla z14 (sin enviar la posición del jugador) y `GET /api/v1/world/locations/{id}` al tocar una ubicación en el mapa (`LocationSheet`).
- **Privacidad y GPS en primer plano**: solo `ACCESS_FINE_LOCATION` y `ACCESS_COARSE_LOCATION`; `ACCESS_BACKGROUND_LOCATION` y `FOREGROUND_SERVICE_LOCATION` bloqueados en `app.config.ts`. Explicación previa al pedir permiso, marcador pixel art del jugador, radio de precisión, botones de centrar y seguir, y manejo de permiso negado/bloqueado, ubicación apagada y errores de red.
- **HUD y navegación**: avatar, nombre de relleno, zona actual (ubicación más cercana calculada en el teléfono), estado del GPS en insignia con borde de estado y sombra pixel (`TopHud`), controles flotantes con sombra dura (`MapControls`) y barra inferior con pestaña Mapa resaltada y el resto en estado "PRONTO" (`BottomNav`).
- **Corrección de arranque en Metro (`metro.config.js`)**: `@sinclair/typebox/build/esm/type/object/object.mjs` declara `var Object = _Object_`; al transpilarse a CJS en Metro, Babel elevaba `var Object` como `undefined` antes de `Object.defineProperty(exports, '__esModule', ...)`, causando `[runtime not ready]: TypeError: Cannot read property 'defineProperty' of undefined` al abrir la app (reproducido tanto en `um-la-plata-v2.apk` release como en `app-debug.apk`). Se forzó la resolución CJS (`require`) de `@sinclair/typebox` en `apps/mobile/metro.config.js`, cubierto por `test/metroConfig.test.ts`.

## Qué se probó (y cómo)

Probado en Windows (PC del responsable) contra el stack Docker de TASK 01 (`http://localhost:8080`, `game-db.dump` restaurado con 7.338 ubicaciones y 50.964 elementos OSM) y emulador Android `Medium_Phone` (`sdk_gphone16k_x86_64`, API 37, páginas de 16 KB) con `adb reverse tcp:8080 tcp:8080` y `tcp:8081`:

| # | Prueba | Resultado | Evidencia |
|---|---|---|---|
| 1 | Tests unitarios y de componente (`pnpm --filter @game/mobile test`) | OK | 34/34 tests en 3 suites (`logic.test.ts`, `MapScreen.test.tsx`, `metroConfig.test.ts`) |
| 2 | Typecheck (`pnpm --filter @game/mobile typecheck`) y límites (`pnpm lint:boundaries`) | OK | 0 errores; 111 módulos, 185 dependencias sin violaciones |
| 3 | Servidor TASK 01 (`/ready` y admin web) | OK | `/ready` HTTP 200 (7.338 ubicaciones, 50.964 OSM, tiles HTTP 200); admin HTTP 200 |
| 4 | Diagnóstico del cierre al abrir (`um-la-plata-v2.apk` y `app-debug.apk`) | OK | `logcat` confirmó `TypeError: Cannot read property 'defineProperty' of undefined` en arranque JS; resuelto con fix CJS de `@sinclair/typebox` |
| 5 | Mapa desde PMTiles propias y estilo pixel art en emulador | OK | Plaza Moreno, Catedral y calles cargadas desde `la-plata.pmtiles`; captura 01 |
| 6 | Permiso de ubicación (explicación previa, otorgar y negar) | OK | Diálogo previo, *While using the app* y *Don't allow*; capturas 01 y 06 |
| 7 | Posición simulada (`geo fix`), movimiento del marcador, modo seguir y HUD | OK | Marcador en Plaza Moreno → movimiento hacia Catedral; HUD actualiza a "Claro de Plaza Mariano Moreno" y "Santuario de la Perpetuidad"; capturas 01, 02 y 04 |
| 8 | Ubicaciones y detalle desde la API (`LocationSheet`) | OK | "Claro de Plaza Mariano Moreno" (`recovery_area`) y "Escuela De Educación Primaria 127 Mary O'Graham" (`Zona protegida`); capturas 03 y 05 |
| 9 | Error de red y reintento (`docker compose stop/start caddy`) | OK | Aviso "No se pudo conectar con el servidor del juego" + botón REINTENTAR y recuperación; capturas 04 y 05 |

## Qué falta / limitaciones

- **Prueba en teléfono físico por USB (Tarea 4)**: pendiente; el cable USB-C disponible durante la sesión solo transmitía energía (sin datos para `adb`).
- **Compilación Release en Windows (`assembleRelease`)**: `expo-modules-core` falló con `ninja: error: manifest 'build.ninja' still dirty after 100 tries` bajo CMake 3.22.1 en Windows, y `safeareacontext` requirió CMake 3.31.6 + `buildStagingDirectory` corto para el build Debug (`app-debug.apk`). El APK release actualizado para distribución de pruebas queda pendiente de generar con esa configuración o en Linux.
- **Fuera de alcance**: autenticación, personajes, inventario, combate, PvP, escuadras, chat, misiones, plantas, saqueo y GPS en segundo plano.

## Capturas (`docs/screenshots/mobile/`)

- `01-mapa-plaza-moreno.png` — mapa pixel art en Plaza Moreno con GPS activo (`±5 m`) y HUD.
- `02-movimiento-gps.png` — actualización de posición simulada y HUD.
- `03-detalle-ubicacion.png` — detalle de "Claro de Plaza Mariano Moreno" desde la API.
- `04-error-red.png` — modo seguir sobre "Santuario de la Perpetuidad" y aviso de error de red al detener `caddy`.
- `05-reintentar-ok.png` — recuperación tras REINTENTAR mostrando escuela como "Zona protegida".
- `06-permiso-negado.png` — estado con permiso de ubicación negado.
- `07-hud-pulido.png` — pulido visual de `TopHud`, `MapControls` y `BottomNav`.
