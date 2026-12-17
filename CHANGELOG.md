# Changelog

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
