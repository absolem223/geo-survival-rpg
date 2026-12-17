#!/usr/bin/env bash
# Descarga el extracto de Argentina de Geofabrik y verifica su MD5.
set -euo pipefail
DEST="${1:-data/osm}"
BASE="https://download.geofabrik.de/south-america/argentina-latest.osm.pbf"
mkdir -p "$DEST"
curl -fL --retry 3 -C - -o "$DEST/argentina-latest.osm.pbf" "$BASE"
curl -fsSL -o "$DEST/argentina-latest.osm.pbf.md5" "$BASE.md5"
(cd "$DEST" && md5sum -c argentina-latest.osm.pbf.md5)
