# Base de datos

PostgreSQL 16 + PostGIS 3.5. Migraciones por módulo en `modules/<m>/migrations/*.sql`, aplicadas en orden por
`packages/kernel` y registradas en `public.schema_migrations (module, name)`.

## Roles

| Rol | Uso | Permisos |
| --- | --- | --- |
| `postgres` | migraciones, seed, importación OSM | dueño de todo |
| `game_api` | API en ejecución | `SELECT` en `osm.*`; `SELECT, INSERT, UPDATE` en `world.locations`; `SELECT, INSERT` en `world.location_audit` |

## `osm.features` (datos reales, recreada en cada importación)

`osm_type`, `osm_id`, `kind` (building, poi, park, road, railway, water, landuse), `name`, `tags jsonb`,
`geom geometry(Geometry, 4326)`. Índices GiST en `geom`, btree en `kind` y `(osm_type, osm_id)`.

## `world.locations` (capa ficticia)

UUID, referencia OSM `(osm_type, osm_id)` única, `geom` (punto sobre la superficie), nombre y categoría originales,
`original_tags`, ficción (`fiction_name`, `category`, `condition`, `vegetation`, `risk`), seguridad (`sensitive`,
`sensitive_reason`, `public_access`), `created_at/by`, `updated_at/by`.

CHECKs: categorías válidas; lugar sensible ⇒ ni saqueo ni combate; saqueo ⇒ acceso público; sensible ⇒ motivo.

## `world.location_audit` (append-only)

`location_id`, `actor`, `action`, `changes jsonb` (`{campo: {from, to}}`), `at`.

## Retención y backups

Pendiente para Fase 7 (M16). Para el prototipo: `docker compose exec db pg_dump -U postgres game > backup.sql`.
