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
