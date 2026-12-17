# Imagen única para el monorepo Node: target `api` (servidor + migraciones) y target `admin` (estáticos servidos por Caddy).
FROM node:22-alpine AS workspace
# Opcional: certificado de un proxy corporativo para instalar dependencias (vacío en una red normal).
ARG EXTRA_CA_CERT=""
WORKDIR /app
COPY . .
RUN set -e; \
    if [ -n "$EXTRA_CA_CERT" ]; then printf '%s\n' "$EXTRA_CA_CERT" > /tmp/extra-ca.crt; export NODE_EXTRA_CA_CERTS=/tmp/extra-ca.crt; fi; \
    npm install -g pnpm@10.28.0 --no-fund --no-audit; \
    pnpm install --frozen-lockfile; \
    rm -f /tmp/extra-ca.crt

FROM workspace AS admin-build
RUN pnpm --filter @game/admin-web build

FROM workspace AS api
ENV NODE_ENV=production PORT=3000
EXPOSE 3000
HEALTHCHECK --interval=10s --timeout=3s --retries=5 CMD wget -qO- http://127.0.0.1:3000/health || exit 1
CMD ["pnpm", "--filter", "@game/server", "start"]

FROM caddy:2-alpine AS admin
COPY infra/caddy/admin.Caddyfile /etc/caddy/Caddyfile
COPY --from=admin-build /app/apps/admin-web/dist /srv
