# Arquitectura

Monolito modular en TypeScript (Node 22) dentro de un monorepo pnpm. Base aprobada: propuesta de arquitectura Fase 0.

```text
Navegador (admin) ──► Caddy :8080 ──► /api, /health, /ready ──► Fastify (apps/server)
                         │                                         ├─ M03 world  (modules/world)
                         │                                         └─ M01 identity (modules/identity, dev)
                         ├─► /tiles/la-plata.pmtiles (estático, Range)      │
                         ├─► /fonts/* (glifos)                              ▼
                         └─► admin (estáticos)              PostgreSQL 16 + PostGIS 3.5
                                                             ├─ schema osm   (datos reales, solo lectura para la API)
                                                             └─ schema world (capa ficticia + auditoría)
Pipeline offline: Geofabrik → osmium (recorte) → osm2pgsql flex → osm.features
                                              └→ Planetiler → la-plata.pmtiles
```

## Principios aplicados

- **Datos reales y ficción separados:** `osm.features` se reemplaza entero en cada importación; `world.locations` tiene
  UUID propio y guarda `(osm_type, osm_id)` como referencia. Reimportar no borra ediciones (el seed es idempotente).
- **Servidor autoritativo:** el admin solo envía intenciones (`PATCH .../fiction`); el dominio valida.
- **Seguridad en dos capas:** reglas en `modules/world/src/domain` y CHECK constraints en la base.
- **Mínimo privilegio:** la API se conecta como `game_api`: lee `osm`, lee/escribe `world.locations`, solo inserta y lee
  `world.location_audit` (auditoría append-only). Las migraciones y el seed corren como administrador.
- **Contratos primero:** esquemas TypeBox en `packages/contracts`; Fastify valida con ellos y genera el OpenAPI.
- **Mapa sin servidores externos en ejecución:** PMTiles y glifos se sirven desde Caddy.

## Estilo visual

`packages/map-style` arma el estilo MapLibre desde una paleta única. Las texturas (pasto, bosque, agua, ladrillo) y los
íconos de categorías son pixel art definido como matrices y rasterizado en el navegador, sin archivos binarios. La
geografía es la de OSM sin modificar; el look sale de colores, texturas, extrusiones 3D desde zoom 15 e íconos.

## Lo que no hay (a propósito)

Microservicios, Redis, colas, bus de eventos (no hay consumidores todavía), login real, GPS de jugadores.
