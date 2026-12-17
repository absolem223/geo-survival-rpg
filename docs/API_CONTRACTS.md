# Contratos de API

Fuente de verdad: `packages/contracts/src`. OpenAPI generado: `packages/contracts/openapi/openapi.json`
(`pnpm openapi`; un test falla si queda desactualizado).

| Método y ruta | Auth | Respuesta |
| --- | --- | --- |
| `GET /health` | — | `{ status, uptimeSeconds }` |
| `GET /ready` | — | `{ status: ready|not_ready, checks }` (database, worldSchema, osmData, tiles); 503 si algo falla |
| `GET /api/v1/world/locations?bbox=&category=` | — | GeoJSON FeatureCollection de ubicaciones (punto representativo), `truncated` |
| `GET /api/v1/world/locations/{id}` | — | Detalle: `original` (OSM), `fiction`, `safety`, timestamps |
| `PATCH /api/v1/world/locations/{id}/fiction` | Bearer admin | Detalle actualizado; 401/403/404; 422 si viola reglas de seguridad |
| `GET /api/v1/world/locations/{id}/audit` | — | Historial de cambios (agregado para el panel de auditoría) |
| `GET /api/v1/world/osm-features?bbox=&kind=` | — | Elementos OSM reales sin ficción |

`bbox` = `minLon,minLat,maxLon,maxLat`, área máxima 0,05 grados² (400 si se excede); máximo 2000 elementos.

Errores: `{ error: <código estable>, message }`. Códigos de dominio: `world.sensitive_location`,
`world.no_public_access`, `world.location_not_found`, `world.bbox_too_large`, `identity.unauthenticated`,
`identity.forbidden`.

Eventos: todavía no se publican eventos de dominio; se agregarán con su JSON Schema versionado cuando exista un consumidor.
