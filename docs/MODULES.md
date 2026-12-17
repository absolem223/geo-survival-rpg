# Módulos

| Módulo | Paquete | Estado | Dueño de |
| --- | --- | --- | --- |
| M01 Identity | `modules/identity` | Solo auth de desarrollo por token (roles admin/viewer) | — |
| M03 World & Geospatial | `modules/world` | Implementado para el prototipo | schema `world` |
| M14 Administración (UI) | `apps/admin-web` | UI mínima del mapa y edición de ficción | — |
| M16 Infraestructura | `docker-compose.yml`, `infra/`, `packages/kernel` | Compose, migraciones, health | `public.schema_migrations` |
| Datos OSM | `tools/osm-import` | Pipeline de importación | schema `osm` |
| M02, M04–M13, M15 | — | No iniciados (fuera de alcance de TASK 01) | — |

Cada módulo tiene su `README.md` con API pública, datos, configuración y pruebas.
