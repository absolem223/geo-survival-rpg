# Herramientas de datos

| Script | Qué hace |
| --- | --- |
| `osm-import/download.sh` | Baja `argentina-latest.osm.pbf` de Geofabrik y verifica el MD5 |
| `osm-import/extract.sh` | Recorta La Plata (`LA_PLATA_BBOX`, por defecto el partido) con osmium |
| `osm-import/import.sh` | Carga el recorte en `osm.features` con osm2pgsql flex (`flex.lua`) |
| `tiles/build.sh` | Genera `data/tiles/la-plata.pmtiles` con Planetiler (`la-plata.yml`) en Docker |
| `fonts/fetch.sh` | Baja los glifos Noto Sans a `data/fonts` |

Capas de teselas: `water`, `landcover`, `buildings` (con `height`/`levels`), `roads`, `railways`, `pois`, `places`.
