#!/usr/bin/env bash
# Importa el recorte de La Plata a PostGIS (schema osm) con osm2pgsql flex y crea la capa ficticia por defecto.
# Requiere: DATABASE_ADMIN_URL (o PG* estándar). Uso: tools/osm-import/import.sh [recorte.osm.pbf]
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"
PBF="${1:-data/osm/la-plata.osm.pbf}"
URL="${DATABASE_ADMIN_URL:?Falta DATABASE_ADMIN_URL}"
[ -f "$PBF" ] || { echo "No existe $PBF. Corré primero tools/osm-import/extract.sh" >&2; exit 1; }
osm2pgsql --create --output=flex --style="$HERE/flex.lua" --database="$URL" "$PBF"
psql "$URL" -v ON_ERROR_STOP=1 -c "ANALYZE osm.features;" \
  -c "SELECT kind, count(*) FROM osm.features GROUP BY kind ORDER BY kind;"
