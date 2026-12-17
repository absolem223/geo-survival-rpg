# Decisiones (ADR resumidos)

| # | Fecha | Decisión | Motivo |
| --- | --- | --- | --- |
| 001 | 2026-12-16 | Monolito modular TS, pnpm, Fastify, Kysely, TypeBox, PostGIS, Caddy, Planetiler | Propuesta de arquitectura aprobada |
| 002 | 2026-12-16 | Cliente Android con React Native + MapLibre (Fase 2) | Elegido por el responsable del proyecto |
| 003 | 2026-12-17 | Los paquetes del monorepo exportan TypeScript y el servidor corre con `tsx` | Evita un paso de build por paquete en el prototipo; revisar antes de producción |
| 004 | 2026-12-17 | Planetiler con perfil YAML propio y solo fuente OSM | No depende de descargas extra (océanos, Natural Earth) y deja la forma de las capas bajo control |
| 005 | 2026-12-17 | Planetiler corre en `eclipse-temurin:25-jre` con el jar de GitHub | Planetiler 0.11 exige Java 25; la imagen oficial está en ghcr.io |
| 006 | 2026-12-17 | Enums como `text` + CHECK, no tipos ENUM de Postgres | Más fáciles de evolucionar con migraciones; un test compara el CHECK con el contrato |
| 007 | 2026-12-17 | Lugares sensibles no muestran su nombre real en la ficción ("Zona protegida") | No revelar información sobre ocupantes (GDD §15) |
| 008 | 2026-12-17 | Auth de desarrollo por token (M01 dev-only) | El PATCH exige rol admin desde ya; Google OIDC llega en Fase 2 |
| 009 | 2026-12-17 | Sin bus de eventos todavía | No hay consumidores; se agrega con el primer módulo que lo necesite |
| 010 | 2026-12-17 | Endpoint extra `GET /locations/{id}/audit` | El panel necesita mostrar el historial; no cambia los endpoints pedidos |
| 011 | 2026-12-17 | App móvil con Expo SDK 58 (React Native 0.88, nueva arquitectura) y build nativa propia (`expo prebuild`), no Expo Go | MapLibre RN es un módulo nativo; Expo Go no lo incluye |
| 012 | 2026-12-17 | `@maplibre/maplibre-react-native` 11.5.2 (MapLibre Native Android 13.6.1) | v11 solo soporta la nueva arquitectura (la que usa Expo 58) y MapLibre Native ≥ 11.7 lee PMTiles remotas (`pmtiles://https://…`) |
| 013 | 2026-12-17 | El pixel art del estilo se exporta a PNG (`pnpm --filter @game/map-style sprites`) y se empaqueta en la app | MapLibre Native no tiene el `styleimagemissing` con generación en runtime del admin web; las imágenes salen de las mismas matrices de `pixels.ts` |
| 014 | 2026-12-17 | El GPS es solo en primer plano (`expo-location`), procesado en el teléfono; el marcador es una capa propia, no el puck nativo de MapLibre | Privacidad (TASK 02): sin permiso de segundo plano, sin envío ni historial de posiciones |
| 015 | 2026-12-17 | La app pide ubicaciones por celdas fijas de la grilla de teselas z14 y no por la vista exacta | El servidor ve qué celdas se miran (lo mismo que revelan las teselas), no la posición; además permite cachear por celda |
| 016 | 2026-12-17 | Servidor configurable en build con `EXPO_PUBLIC_GAME_SERVER_URL` (por defecto `http://localhost:8080` + `adb reverse`) | Sirve igual en emulador y teléfono por USB sin escribir IPs privadas en el código |
| 017 | 2026-12-17 | Estilo v2: chapa oxidada, hormigón, asfalto gris y arbolado de vereda decorativo | Referencias visuales del 2026-12-17; los árboles son decoración del estilo, no datos geográficos |
