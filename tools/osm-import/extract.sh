#!/usr/bin/env bash
# Recorta La Plata del extracto de Argentina de Geofabrik.
# Uso: tools/osm-import/extract.sh [entrada.osm.pbf] [salida.osm.pbf]
set -euo pipefail
IN="${1:-data/osm/argentina-latest.osm.pbf}"
OUT="${2:-data/osm/la-plata.osm.pbf}"
BBOX="${LA_PLATA_BBOX:--58.20,-35.20,-57.78,-34.82}"
[ -f "$IN" ] || { echo "No existe $IN. Descargalo de https://download.geofabrik.de/south-america/argentina-latest.osm.pbf" >&2; exit 1; }
mkdir -p "$(dirname "$OUT")"
osmium extract --bbox "$BBOX" --strategy complete_ways --overwrite -o "$OUT" "$IN"
osmium fileinfo "$OUT" | grep -E "Bounding|Size" || true
echo "Recorte listo: $OUT (bbox $BBOX)"
