# Herramientas OSM (osmium + osm2pgsql) para el pipeline de importación. Se usa con `docker compose --profile tools`.
FROM ubuntu:24.04
RUN apt-get update \
 && DEBIAN_FRONTEND=noninteractive apt-get install -y --no-install-recommends osm2pgsql osmium-tool postgresql-client ca-certificates \
 && rm -rf /var/lib/apt/lists/*
WORKDIR /work
COPY tools/osm-import/ /tools/osm-import/
ENTRYPOINT ["bash"]
