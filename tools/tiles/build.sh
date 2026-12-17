#!/usr/bin/env bash
# Genera data/tiles/la-plata.pmtiles con Planetiler a partir del recorte OSM.
# Usa Docker (eclipse-temurin:25-jre + planetiler.jar) para no depender de Java local.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
PLANETILER_VERSION="${PLANETILER_VERSION:-0.11.2}"
JAR="$ROOT/data/tools/planetiler-$PLANETILER_VERSION.jar"
mkdir -p "$ROOT/data/tools" "$ROOT/data/tiles"
if [ ! -f "$JAR" ]; then
  curl -fL -o "$JAR" "https://github.com/onthegomap/planetiler/releases/download/v$PLANETILER_VERSION/planetiler.jar"
fi
[ -f "$ROOT/data/osm/la-plata.osm.pbf" ] || { echo "Falta data/osm/la-plata.osm.pbf (tools/osm-import/extract.sh)" >&2; exit 1; }
docker run --rm -v "$ROOT:/work" -w /work eclipse-temurin:25-jre \
  java -Xmx2g -jar "/work/data/tools/planetiler-$PLANETILER_VERSION.jar" generate-custom \
  --schema=/work/tools/tiles/la-plata.yml \
  --osm_path=/work/data/osm/la-plata.osm.pbf \
  --output=/work/data/tiles/la-plata.pmtiles --force
ls -la "$ROOT/data/tiles/la-plata.pmtiles"
