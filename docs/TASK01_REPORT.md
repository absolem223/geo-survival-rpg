# TASK 01 — Informe técnico: prototipo del mundo de La Plata

Fecha: 2026-12-17. Rama `task-01-la-plata-world`.

## Qué se implementó

- **Monolito modular** (pnpm, TypeScript estricto): `modules/world` (M03, capa ficticia), `modules/identity`
  (M01, autenticación **solo de desarrollo** con roles `admin` y `viewer`), `packages/contracts` (TypeBox + OpenAPI),
  `packages/kernel` (DB y migraciones), `packages/map-style` (estilo y pixel art), `apps/server` (Fastify),
  `apps/admin-web` (React + MapLibre).
- **Base**: PostgreSQL 16 + PostGIS 3.5. `osm.features` (datos reales, solo lectura para la API) y
  `world.locations` + `world.location_audit` (ficción y auditoría append-only). Rol `game_api` de mínimo privilegio.
- **Reglas de seguridad**, en el dominio y como CHECK en la base: escuelas/jardines, hospitales/centros de salud,
  servicios de emergencia y viviendas son sensibles; un lugar sensible no puede ser saqueo ni combate; el saqueo exige
  acceso público. La API no recibe ni expone coordenadas de jugadores.
- **API**: `GET /api/v1/world/locations?bbox=&category=`, `GET /locations/{id}`, `PATCH /locations/{id}/fiction`
  (rol admin), `GET /locations/{id}/audit`, `GET /osm-features?bbox=&kind=`, `GET /health`, `GET /ready`.
  Contrato en `packages/contracts/openapi/openapi.json`.
- **Pipeline de mapa**: osmium (recorte) → osm2pgsql flex (`osm.features`) → Planetiler 0.11.2 con perfil propio
  (`tools/tiles/la-plata.yml`) → `la-plata.pmtiles` servido por Caddy con Range. Sin teselas de terceros.
- **Admin web**: mapa pixel solarpunk con edificios 3D, íconos por categoría, selección por clic, edición de nombre,
  categoría, estado, vegetación y riesgo, datos OSM originales e historial de auditoría.
- **Docker Compose**: `db`, `migrate` (migraciones + seed), `api`, `admin`, `caddy` (gateway en :8080), `osm-tools`
  (perfil `tools`).

## Datos usados

- Extracto `argentina-latest.osm.pbf` de Geofabrik (fecha OSM 2026-12-16T21:21:18Z,
  SHA256 `3E73EFD2…1356FD`), descargado por el usuario y recortado al bbox `-58.20,-35.20,-57.78,-34.82`.
- Resultado: 50.964 elementos OSM; 7.338 ubicaciones de juego; PMTiles de 3,5 MB (zoom 10–15, 2.574 teselas).
- No se inventaron datos geográficos.

## Qué se probó (y cómo)

| # | Criterio | Resultado | Evidencia |
|---|---|---|---|
| 1 | Compose levanta | OK | 5 servicios `healthy` tras `docker compose up -d` |
| 2 | API y DB sanas | OK | `/ready`: database, worldSchema (7338), osmData (50964), tiles (HTTP 200) |
| 3 | Mapa desde PMTiles propias | OK | `/tiles/la-plata.pmtiles` vía Caddy; captura 01 |
| 4 | Calles y diagonales | OK | captura 01 |
| 5 | Plaza Moreno y Catedral | OK | captura 02 |
| 6 | Info OSM de la Catedral | OK | way/119950663, captura 04 |
| 7 | Renombrar a "Santuario de la Perpetuidad" | OK | desde la UI; captura 04 |
| 8 | Categoría y riesgo editables | OK | Catedral riesgo high→extreme (UI); Plaza Moreno → `recovery_area`, vegetación `overgrown` (API) |
| 9 | Persiste tras reiniciar | OK | `docker compose down` + `up -d` (sin `-v`): nombre, riesgo y categoría intactos |
| 10 | API devuelve lo actualizado | OK | `GET /locations/{id}` tras el reinicio |
| 11 | Auditoría | OK | `GET /locations/{id}/audit`: actor `dev-admin`, diff `from/to` |
| 12 | Escuelas y hospitales sensibles | OK | 319 escuelas/jardines, 132 hospitales/centros de salud, 85 emergencia, 34 viviendas; 0 escuelas u hospitales OSM sin marcar (SQL); captura 05 |
| 13 | Tests automáticos de restricciones | OK | 43 unitarios + 15 de integración (PostGIS real con Testcontainers) |

Además, en el stack real: PATCH de una escuela real (Colegio Nacional) a `food_supply_point` o `encounter_zone` → **422**
`world.sensitive_location`; PATCH con token viewer → **403**; sin token → **401**; 0 puntos de saqueo sin acceso
público. `pnpm typecheck` y `pnpm lint:boundaries` limpios.

## Qué falta / limitaciones

- La autenticación es **solo de desarrollo** (tokens estáticos en `.env`). Google login queda para su tarea.
- La clasificación automática es heurística por etiquetas OSM: muchos edificios con nombre quedan como
  "Punto de referencia" genérico (4.471). Se curan desde el admin.
- Las alturas 3D salen de OSM (`height`, `building:levels`); la Catedral figura con `height=20` en OSM, por eso su
  volumen se ve bajo comparado con la realidad (las torres no están modeladas). No se corrigió a mano.
- La imagen `osm-tools` (Dockerfile con osm2pgsql/osmium) **no se pudo construir** en el entorno de desarrollo por
  restricciones de red; el pipeline se corrió con las mismas herramientas instaladas en el host. No está probada.
- Planetiler necesita Java 25 (se corre en `eclipse-temurin:25-jre`).
- No hay CI configurado en el repositorio.
- Fuera de alcance (no implementado, sin placeholders): app Android, login, personajes, inventario, combate, PvP,
  escuadras, chat, GPS de jugadores, misiones, plantas/frutos y pasos→nivel.

## Cómo correrlo

Ver `README.md`. Resumen: copiar `.env.example` a `.env`, poner el extracto en `data/osm/`, correr
`tools/osm-import/extract.sh`, `tools/tiles/build.sh`, `tools/fonts/fetch.sh`, `tools/osm-import/import.sh`,
y luego `docker compose up -d`. Admin en http://localhost:8080.

## Capturas

- `screenshots/01-la-plata-overview.png` — trazado, diagonales y parques.
- `screenshots/02-plaza-moreno-catedral-3d.png` — Plaza Moreno y la Catedral ("Santuario de la Perpetuidad") en 3D.
- `screenshots/03-estacion-la-plata.png` — estación de tren.
- `screenshots/04-catedral-tras-reinicio.png` — panel de la Catedral tras reiniciar, con auditoría.
- `screenshots/05-escuela-sensible.png` — escuela marcada como zona protegida.
