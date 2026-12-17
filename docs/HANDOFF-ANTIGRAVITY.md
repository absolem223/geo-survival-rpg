# Traspaso a Antigravity (2026-12-17)

Estado del proyecto y pasos para seguir **en la PC del responsable** (Windows), donde se puede correr Docker, el
emulador de Android y `adb`, cosas que el entorno en la nube donde se armó todo no puede hacer.

Antigravity lee `AGENTS.md` en la raíz del repo (reglas del proyecto) automáticamente
([docs de reglas](https://antigravity.google/docs/rules.md)). Leelo primero, y después este archivo.

## 1. Qué es el proyecto

RPG de supervivencia geolocalizado sobre La Plata real. Monolito modular TypeScript, servidor autoritativo.
Idioma de trabajo con el responsable: **español rioplatense**. Documentos: `docs/ARCHITECTURE.md`, `docs/MODULES.md`,
`docs/DECISIONS.md` (ADR 001–017), `docs/ROADMAP.md`. El GDD v0.1 no está en el repo: **no se modifica ni se amplía el
alcance sin aprobación**.

## 2. Qué está hecho

| Rama / PR | Qué es | Estado |
| --- | --- | --- |
| `task-01-la-plata-world` · [PR #1](https://github.com/absolem223/geo-survival-rpg/pull/1) → `main` | TASK 01: API, PostGIS, PMTiles, admin web, reglas de lugares sensibles | Listo para revisión. Criterios 1–13 probados con OSM real (`docs/TASK01_REPORT.md`) |
| `task-02-mobile-map` · [PR #3](https://github.com/absolem223/geo-survival-rpg/pull/3) → `task-01-la-plata-world` | TASK 02: app Android (`apps/mobile`) | Borrador. Compila, 33 tests Jest pasan. **Nunca se probó en emulador ni en teléfono con el servidor**. En el teléfono del responsable la primera versión se cerraba al abrir |
| `claude/project-thread-btk09c` · [PR #2](https://github.com/absolem223/geo-survival-rpg/pull/2) | TASK 03: estudio de factibilidad del modo ambiental. Solo investigación | Listo |

Orden de merge recomendado: #1, luego #3 (y #2), apuntando cada uno a `main` cuando el anterior entre.

## 3. Reglas que no se pueden saltear

- **Privacidad (TASK 02):** solo ubicación en primer plano; sin `ACCESS_BACKGROUND_LOCATION`; la posición no se sube al
  servidor, no se guarda historial ni se comparte. A la API solo viajan bboxes de celdas fijas de la grilla z14.
- **Lugares sensibles (TASK 01):** escuelas, hospitales, emergencia y viviendas no pueden ser saqueo ni combate; el
  saqueo solo con acceso público. Las reglas viven en `modules/world/src/domain/*` y como CHECK en la base: no se relajan.
- Fuera de alcance hasta nueva orden: Google login, registro, personajes, inventario, crafteo, supervivencia,
  zombies, combate, PvP, escuadras, chat, misiones, progresión, plantas, saqueo, GPS en segundo plano, envío de
  posiciones al servidor, audio/voz (TASK 03 es solo estudio).
- **Nunca `docker compose down -v`** (borra la base). Nunca afirmar que algo funciona sin haberlo probado.
- Un módulo solo usa la API pública (`src/index.ts`) de otro; la app móvil solo usa `@game/contracts` y
  `@game/map-style` (`pnpm lint:boundaries` lo verifica).
- Cada cambio visible: `CHANGELOG.md`; cada decisión: `docs/DECISIONS.md`.
- Mensajes de commit y descripciones de PR en español, como el resto del historial.

## 4. La PC del responsable (relevada 2026-12-17)

- Windows, AMD Ryzen 5 1600, 32 GB RAM. `E:` con ~140 GB libres.
- Android Studio en `E:\Android Studio` (JDK incluido: `E:\Android Studio\jbr`, Java 21). SDK en
  `E:\AndroidStudioSDK`. `ANDROID_HOME` **no** está definido y `adb` no está en el `PATH`.
- El `java` del `PATH` es **1.8** (viejo): Gradle necesita JDK 17+. Usar `JAVA_HOME` apuntando al JBR.
- En el SDK hay platforms 34, 36 y 36.1, build-tools hasta 37, imagen de sistema Android 37 x86_64 y un AVD
  `Medium_Phone`. **No hay NDK ni cmdline-tools.**
- Node 24.13, pnpm 11.6 (el repo fija `pnpm@10.28.0`: usar `corepack enable` o `npx pnpm@10.28.0`), git 2.47.
- **Docker no está instalado** y WSL tampoco. **La virtualización (SVM) está apagada en la BIOS**: sin eso no
  anda ni Docker Desktop ni el emulador acelerado. El responsable ya sabe y tiene que hacerlo él.
- Red: Ethernet (no hay Wi-Fi) y Tailscale.

### Requisitos previos (los hace el responsable, no el agente)

1. BIOS: activar **SVM Mode** (AMD-V).
2. Instalar **Docker Desktop** con WSL 2.
3. Android Studio › SDK Manager: instalar **SDK Platform 37**, **NDK 27.1.12297006** y **CMake** (la versión que pida
   Gradle), y **Command-line Tools**. Aceptar licencias (`sdkmanager --licenses`).
4. Teléfono Android: Depuración por USB activada.

## 5. Dónde está cada cosa

En `E:\geo-survival-rpg` (esta carpeta **no es un repo git**):

- `1-codigo-tiles-osm.zip` + `2-fuentes-*.zip` (4 zips): código de TASK 01 y datos generados (`data/tiles/la-plata.pmtiles`,
  `data/fonts/`, `data/osm/la-plata.osm.pbf`). Son datos **no versionados** (`.gitignore`). Descomprimir todos en la
  misma carpeta. El código del zip es el de TASK 01: el código vigente se clona de GitHub.
- `geo-survival-rpg.bundle`: respaldo git de TASK 01.
- `argentina-261216.osm.pbf`: extracto de Argentina de Geofabrik (OSM 2026-12-16), por si hace falta regenerar.
- `task02-apk\um-la-plata-v2.apk` (68 MB): APK release de la app (sin R8, con pantalla de error al cerrarse).
- `handoff\game-db.dump`: **copia de la base** (esquemas `osm` y `world`, 7.338 ubicaciones, 50.964 elementos OSM).
  Incluye dos ediciones de prueba hechas en TASK 01: la Catedral se llama "Santuario de la Perpetuidad" y Plaza Moreno
  es `recovery_area`. Evita tener que reimportar OSM.
- `handoff\references\`: 8 imágenes de referencia de estilo (ciudad invadida por vegetación, pixel art isométrico
  oxidado, contenedores solares y el HUD móvil de La Plata). Sirven de guía visual; **no se copian**, se adaptan al estilo
  del proyecto. El proyecto **no se renombra** por ahora (el responsable está pensando el nombre).

## 6. Levantar todo en la PC

```powershell
# 1) Código (ruta corta: evita el límite de 260 caracteres de Windows en el build nativo)
cd E:\
git clone https://github.com/absolem223/geo-survival-rpg.git gsr      # repo privado: iniciar sesión con GitHub
cd gsr
git checkout task-02-mobile-map

# 2) Datos no versionados: descomprimir los zips de E:\geo-survival-rpg dentro de E:\gsr
#    (deben quedar data\tiles\la-plata.pmtiles y data\fonts\Noto Sans Bold\...)
Get-ChildItem E:\geo-survival-rpg\*.zip | ForEach-Object { Expand-Archive $_ -DestinationPath E:\gsr_tmp -Force }
Copy-Item E:\gsr_tmp\geo-survival-rpg\data\* E:\gsr\data\ -Recurse -Force

# 3) Configuración
Copy-Item .env.example .env       # editar: contraseñas y DEV_ADMIN_TOKEN (mínimo 16 caracteres)

# 4) Base de datos con los datos ya cargados
docker compose up -d db
docker compose exec -T db psql -U postgres -d game -c "create role game_api login password 'temporal'"
docker compose cp E:\geo-survival-rpg\handoff\game-db.dump db:/tmp/game-db.dump
docker compose exec -T db pg_restore -U postgres -d game --no-owner /tmp/game-db.dump

# 5) Resto de los servicios (el servicio migrate ajusta la contraseña de game_api a la del .env)
docker compose up -d --build

# 6) Verificar
curl http://localhost:8080/ready
```

`/ready` debe responder `ready` con `worldSchema: 7338 ubicaciones`, `osmData: 50964 elementos OSM` y `tiles: HTTP 200`.
El admin web queda en <http://localhost:8080>. Probado en el entorno de desarrollo: la restauración del dump sobre una base
nueva con el rol `game_api` existente. **No se probó la secuencia completa en Windows.**

`pg_restore` puede avisar de objetos que ya existen (extensión PostGIS, esquema `public`): es normal si la cuenta
de las filas da bien. Si algo falla en el paso 4, `docker compose down` (sin `-v`), borrar solo el volumen de la base
(`docker volume ls` para ver el nombre; termina en `pgdata`) y repetir; en una instalación nueva no hay datos propios que perder.

Alternativa sin el dump: `tools/osm-import/extract.sh` + `import.sh` (osm2pgsql). La imagen `osm-tools` **nunca se pudo
construir** en el entorno de desarrollo, así que no está probada.

## 7. Compilar e instalar la app (`apps/mobile`)

Guía completa en `apps/mobile/README.md`. Resumen para Windows:

```powershell
$env:JAVA_HOME    = "E:\Android Studio\jbr"
$env:ANDROID_HOME = "E:\AndroidStudioSDK"
$env:Path         = "$env:ANDROID_HOME\platform-tools;$env:ANDROID_HOME\emulator;$env:Path"

cd E:\gsr
pnpm install
cd apps\mobile
pnpm prebuild                       # genera android\ (no se versiona)
cd android
.\gradlew.bat assembleRelease -PreactNativeArchitectures=arm64-v8a,x86_64
adb install -r app\build\outputs\apk\release\app-release.apk
adb reverse tcp:8080 tcp:8080       # localhost:8080 del teléfono → servidor en la PC
```

- Emulador: `emulator -avd Medium_Phone`. Para la posición: panel "Extended controls › Location" (La Plata: lat -34.9215,
  lon -57.9545). Alternativa: `adb emu geo fix -57.9545 -34.9215`.
- Compilar y probar en el emulador es la **prueba que falta** de los criterios de aceptación 2, 3, 5–11 de TASK 02.
- Variables: `EXPO_PUBLIC_GAME_SERVER_URL` (default `http://localhost:8080`). En emulador sin `adb reverse`: `http://10.0.2.2:8080`.
  Teléfono por Wi-Fi: `http://<IP-de-la-PC>:8080`.

### Lo que se sabe del cierre al abrir

El responsable instaló la v1 en su teléfono: "dijo que necesitaba borrar la caché", el juego mostró un error y al
reabrir se cerraba enseguida. **Causa desconocida.** Sin cable no hubo logcat. Para la v2 se hicieron dos cambios:

1. R8 apagado (`enableMinifyInReleaseBuilds=false` vía `expo-build-properties`).
2. Plugin `apps/mobile/plugins/with-crash-report.js`: guarda la última excepción de Java/Kotlin y de JS en el teléfono y la
   muestra al reabrir con un botón COMPARTIR. No cubre cierres nativos de C++.

Primer paso útil: instalar el APK v2 por USB y mirar `adb logcat -b crash` y `adb logcat | findstr /i "maplibre ReactNative AndroidRuntime"`.
Hipótesis a descartar, en este orden: (a) la v2 ya no se cierra (era R8); (b) biblioteca nativa de MapLibre incompatible
con el ABI o con OpenGL del teléfono (`nativeVariant=opengl`, probar la variante `vulkan` o `androidView="texture"`);
(c) nueva arquitectura de RN 0.88 con algún módulo; (d) el APK de la v1 estaba firmado con la clave de debug y chocaba
con una instalación previa; (e) en el emulador de la PC: la imagen instalada es `ps16k` (páginas de memoria de 16 KB) y las bibliotecas nativas compiladas con NDK 27 podrían no estar alineadas para eso: si el emulador falla y el teléfono no, mirar `logcat` por "page size". **Ninguna está confirmada.**

## 8. Tareas, en el orden que conviene

Las que puede hacer Antigravity directamente en la PC (emulador, Docker, `adb`, pantalla):

1. **Levantar el servidor** (sección 6) y comprobar `/ready` y el admin web. Reportar qué falló.
2. **Diagnosticar el cierre** (sección 7). Si es un bug de la app, corregirlo en `apps/mobile` con un test que lo cubra.
3. **Probar TASK 02 en el emulador** contra los criterios de aceptación del PR #3: mapa desde nuestras PMTiles,
   estilo pixel, permiso de ubicación (otorgar, negar, bloquear), posición simulada y que el marcador se mueva, centrar y
   seguir, ubicaciones y detalle desde la API, errores de red (apagar `caddy` y ver el aviso), TASK 01 sigue andando.
   Sacar capturas reales y agregarlas a `docs/screenshots/mobile/`.
4. **Probar en el teléfono por USB** (pedirle al responsable que lo conecte). Anotar solo lo que se probó de verdad.
5. **Informe técnico de TASK 02** (`docs/TASK02_REPORT.md`, mismo formato que `docs/TASK01_REPORT.md`): qué se implementó, qué
   se probó y dónde, limitaciones y próximos pasos. Marcar el PR #3 como listo para revisión.
6. **Pulido visual** guiado por `handoff\references\04-hud-mapa-la-plata.png` y el resto, adaptado al estilo del
   proyecto: HUD del mapa, íconos, tamaños legibles, contraste. Solo elementos de la TASK 02; los indicadores de
   supervivencia son marcadores visuales sin lógica y solo si hacen falta.

Cosas que **no** conviene delegar sin hablar antes con el responsable: fusionar PRs, cambiar contratos de la API,
tocar el GDD, agregar dependencias o infraestructura, publicar en Google Play.

## 9. Mensaje inicial sugerido para Antigravity

> Leé `AGENTS.md` y `docs/HANDOFF-ANTIGRAVITY.md` de este repo. Estás en `E:\gsr`, rama `task-02-mobile-map`. Hacé las
> tareas 1 a 3 de la sección 8, en ese orden. Cumplí las reglas de la sección 3. Después de cada tarea contame, en
> español, qué hiciste, qué probaste de verdad y qué falló. No declares que algo funciona si no lo viste funcionar.
> Antes de cambiar algo fuera de `apps/mobile` o de instalar herramientas, preguntame.

## 10. Trampas conocidas

- Los paquetes del monorepo exportan TypeScript sin compilar (ADR 003): el servidor corre con `tsx`.
- `packages/map-style` usa la copia 24 de `@maplibre/maplibre-gl-style-spec` (web) y MapLibre RN usa la 26: la app castea el
  estilo (`GameMap.tsx`). El JSON es el mismo.
- Los sprites de la app se generan: `pnpm --filter @game/mobile sprites`. Un test falla si quedan viejos.
- `apps/mobile/android/` y `ios/` no se versionan: se regeneran con `pnpm prebuild`.
- El APK release se firma con la clave de debug: sirve para pruebas, no para Google Play.
- En el entorno en la nube se necesitaron proxies, volúmenes de NDK y hosts habilitados. **Nada de eso aplica en la
  PC del responsable**; el archivo `docker-compose.override.yml` es local de ese entorno y no está versionado.
