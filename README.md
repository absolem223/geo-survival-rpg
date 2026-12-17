# Geo Survival RPG — prototipos TASK 01 y TASK 02: el mundo de La Plata

Prototipo técnico de la base geográfica del juego: La Plata real (OpenStreetMap) servida desde teselas propias, con una
capa ficticia editable desde un admin web y persistida en PostgreSQL/PostGIS (TASK 01), y un primer cliente Android con
el mapa, GPS real en primer plano y las ubicaciones del juego (TASK 02, ver [`apps/mobile/README.md`](apps/mobile/README.md)).
**No es el juego completo**: no hay login de Google, personajes, inventario, combate ni posiciones de jugadores en el
servidor (ver `docs/ROADMAP.md`).

## Qué corre

| Servicio | Qué hace | Puerto |
| --- | --- | --- |
| `db` | PostgreSQL 16 + PostGIS 3.5, volumen persistente `pgdata` | `127.0.0.1:5432` |
| `migrate` | Crea roles, aplica migraciones y genera la capa ficticia por defecto; corre y termina | — |
| `api` | Fastify (M03 World + health), contratos TypeBox → OpenAPI | interno `3000` |
| `admin` | Admin web (React + Vite + MapLibre), estáticos | interno `80` |
| `caddy` | Gateway: `/api`, `/health`, `/ready`, `/tiles` (PMTiles), `/fonts`, admin | **`8080`** |

## Requisitos

- Docker con Compose v2.
- Node 22 y pnpm 10 (solo para desarrollo y pruebas fuera de Docker).
- Para generar el mapa: `osmium` y `osm2pgsql` (o el contenedor `osm-tools`), y Docker para Planetiler.

## Puesta en marcha

```bash
cp .env.example .env            # cambiá las contraseñas y los tokens
tools/fonts/fetch.sh             # glifos de las etiquetas (una vez)

# 1. Datos OSM (una vez, o cuando quieras actualizar el mapa)
tools/osm-import/download.sh     # o bajá a mano argentina-latest.osm.pbf a data/osm/
tools/osm-import/extract.sh      # recorte de La Plata → data/osm/la-plata.osm.pbf
tools/tiles/build.sh             # Planetiler → data/tiles/la-plata.pmtiles

# 2. Servicios
docker compose up -d --build

# 3. Importar OSM a PostGIS y crear la capa ficticia
DATABASE_ADMIN_URL="postgres://postgres:$(grep ^POSTGRES_PASSWORD .env | cut -d= -f2)@127.0.0.1:5432/game" \
  tools/osm-import/import.sh
docker compose run --rm migrate  # vuelve a correr migraciones + seed (idempotente: no pisa ediciones)
```

Sin osmium/osm2pgsql locales: `docker compose --profile tools run --rm osm-tools /tools/osm-import/import.sh`.

Abrí <http://localhost:8080>, pegá el valor de `DEV_ADMIN_TOKEN` en el campo "Token admin (dev)" y hacé click en un
ícono o un edificio.

### Verificar

```bash
curl -s localhost:8080/health
curl -s localhost:8080/ready      # database, worldSchema, osmData y tiles tienen que dar ok
```

### Apagar

```bash
docker compose down        # conserva la base (volumen pgdata)
docker compose down -v     # borra también la base
```

## Desarrollo y pruebas

```bash
pnpm install
pnpm test                 # unitarias + integración (levanta PostGIS con Testcontainers; necesita Docker)
pnpm test:unit            # solo unitarias
pnpm typecheck
pnpm lint:boundaries      # límites entre módulos (dependency-cruiser)
pnpm openapi              # regenera packages/contracts/openapi/openapi.json
pnpm dev:admin            # Vite en :5173, usa el gateway de :8080 para API y teselas
pnpm --filter @game/mobile test   # tests de la app Android (Jest)
```

La app Android tiene su propia guía de compilación e instalación en [`apps/mobile/README.md`](apps/mobile/README.md).

## Estructura

```text
apps/server        Fastify: arranque, health, registro de módulos, CLIs de migración y seed
apps/admin-web     Admin del mundo (M14 UI mínima)
apps/mobile        Cliente Android (Expo + React Native + MapLibre), TASK 02
modules/world      M03 World & Geospatial: capa ficticia, reglas de seguridad, auditoría
modules/identity   M01 Identity, SOLO autenticación de desarrollo por token
packages/contracts Esquemas TypeBox compartidos + OpenAPI generado
packages/kernel    DB y runner de migraciones por módulo
packages/map-style Estilo MapLibre, paleta y pixel art generado por código
packages/testing   PostGIS de prueba con roles y migraciones
tools/             osm-import (osmium + osm2pgsql), tiles (Planetiler), fonts
infra/             Dockerfile, Caddy
docs/              Arquitectura, módulos, contratos, base de datos, decisiones, roadmap
```

## Licencias de datos

Datos de mapa © colaboradores de OpenStreetMap, licencia ODbL. La atribución se muestra en el mapa.
Glifos Noto Sans (OFL) vía openmaptiles/fonts.
