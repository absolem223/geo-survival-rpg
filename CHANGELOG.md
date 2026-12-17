# Changelog

## 0.2.0 — TASK 02: cliente Android

- `apps/mobile`: Expo SDK 58 / React Native 0.88 / MapLibre RN 11.5 con nuestras PMTiles y el estilo compartido.
- GPS solo en primer plano con explicación previa, marcador pixel art, radio de precisión, centrar y seguir; manejo de
  permiso negado o bloqueado, ubicación apagada, sin señal y fuera de La Plata. La posición no sale del teléfono.
- Ubicaciones ficticias desde la API (por celdas de grilla z14) y panel de detalle con los datos reales del contrato.
- HUD pixel art y navegación inferior (solo Mapa activo).
- `@game/map-style`: estilo v2 (chapa oxidada, hormigón, asfalto, arbolado de vereda), sprite del jugador,
  codificador PNG y script `sprites` para exportar el pixel art. Test de validez del estilo.
- Regla de dependency-cruiser: la app móvil no importa módulos del servidor.
- Fix de arranque en `apps/mobile/metro.config.js`: fuerza la entrada CJS de `@sinclair/typebox` para evitar que `var Object = _Object_` pise al `Object` global al transpilar ESM→CJS en Metro (`test/metroConfig.test.ts`).
- Pulido visual en `TopHud`, `BottomNav` y `MapControls` (insignia de estado GPS, contraste, tamaños legibles y sombras pixel).
- Informe técnico en `docs/TASK02_REPORT.md` y capturas del emulador en `docs/screenshots/mobile/`.
- Visión de producto y diseño del juego ("Érase una vez en La Plata") en `ODD.md` y `docs/GAME_DESIGN.md` (solo documentación).
- Ampliación de diseño en `ODD.md` y `docs/GAME_DESIGN.md`: avatar controlado por voz manos libres, combate táctico cooperativo por turnos con arquetipos flexibles y exploración con capa de nubes (solo documentación).
- Ampliación de diseño en `ODD.md` y `docs/GAME_DESIGN.md`: modelo híbrido de refugios, economía mixta de recursos, defensa online/offline sin raids PvP iniciales, autonomía y necesidades del compañero, tres niveles de dificultad y principio global de equidad con la vida real (solo documentación).

## 0.1.0 — TASK 01: prototipo del mundo de La Plata

- Monorepo pnpm con TypeScript estricto, módulos `world` (M03) e `identity` (M01, solo desarrollo).
- Contratos TypeBox compartidos y OpenAPI generado.
- PostGIS con schema `osm` (datos reales, solo lectura para la API) y `world` (capa ficticia + auditoría append-only).
- Reglas de seguridad: escuelas, hospitales, viviendas y servicios de emergencia son sensibles y no pueden ser saqueo ni
  combate; el saqueo exige acceso público. Validadas en el dominio y con CHECK en la base.
- Pipeline OSM: recorte con osmium, importación con osm2pgsql (flex), teselas PMTiles con Planetiler.
- Admin web con MapLibre, estilo pixel solarpunk, panel de edición e historial.
- Docker Compose (db, migrate, api, admin, caddy) con health checks.
- Mapa: los íconos genéricos ("Punto de referencia") solo aparecen desde zoom 17,5 y sin etiqueta hasta zoom 18.
- `docker-compose.override.yml` (local, no versionado) toma el puerto del proxy de `HTTPS_PROXY_PORT`.
- Informe técnico en `docs/TASK01_REPORT.md` y capturas en `docs/screenshots/`.
