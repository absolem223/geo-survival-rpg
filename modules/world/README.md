# M03 — World & Geospatial

Capa ficticia sobre los datos reales de OSM, reglas de seguridad de lugares y auditoría.

## API pública (`src/index.ts`)

- `worldRoutes` — plugin Fastify (`/locations`, `/locations/:id`, `/locations/:id/fiction`, `/locations/:id/audit`, `/osm-features`).
- `WorldRepository` — consultas Kysely, `updateFiction` (transacción + auditoría), `seedFromOsm` (idempotente).
- `classify(osmElement)` — ubicación ficticia por defecto; `assertFictionAllowed` — reglas de seguridad.
- `worldMigrationsDir` — migraciones SQL del módulo.

## Datos

Dueño del schema `world` (`locations`, `location_audit`). Lee `osm.features` (de `tools/osm-import`), nunca la escribe.

## Reglas de seguridad

| Regla | Dónde |
| --- | --- |
| Escuelas, jardines, hospitales, clínicas, viviendas, policía/bomberos/cárceles ⇒ `sensitive` | `domain/classify.ts` |
| Sensible ⇒ categoría `protected_zone`, nombre ficticio genérico | `domain/classify.ts` |
| Sensible ⇒ nunca saqueo ni combate | `domain/rules.ts` + CHECK `sensitive_not_loot_or_combat` |
| Saqueo ⇒ acceso desde espacio público (`access=private` y viviendas no) | `domain/rules.ts` + CHECK `loot_requires_public_access` |
| Viviendas sin nombre no se convierten en ubicaciones | `infra/repository.ts` (`seedFromOsm`) |

## Pruebas

- `pnpm vitest run modules/world` (unitarias: clasificación, reglas, contrato vs. migración).
- Integración en `apps/server/test/world-api.int.test.ts` (API + PostGIS real).
