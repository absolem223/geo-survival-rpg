#!/usr/bin/env bash
# Descarga los glifos (PBF) de Noto Sans para las etiquetas del mapa a data/fonts.
# Fuente: release v2.0 de github.com/openmaptiles/fonts (licencia OFL). Solo se hace una vez.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
TMP="$(mktemp -d)"
curl -fL -o "$TMP/fonts.zip" https://github.com/openmaptiles/fonts/releases/download/v2.0/v2.0.zip
mkdir -p "$ROOT/data/fonts"
unzip -q -o "$TMP/fonts.zip" "Noto Sans Regular/*" "Noto Sans Bold/*" -d "$ROOT/data/fonts"
rm -rf "$TMP"
ls "$ROOT/data/fonts"
