# M01 — Identity (versión de desarrollo)

**Estado:** solo autenticación de desarrollo por token Bearer. Google OIDC llega en la Fase 2.

## API pública (`src/index.ts`)

- `createDevAuth({ adminToken, viewerToken? })` → `{ resolveActor(req), requireRole(role) }`.
- `requireRole('admin')` es un `preHandler` de Fastify: 401 sin token válido, 403 sin el rol, y deja `req.actor`.

## Configuración

| Variable | Uso |
| --- | --- |
| `DEV_ADMIN_TOKEN` | Token con rol `admin` (mínimo 16 caracteres) |
| `DEV_VIEWER_TOKEN` | Token opcional con rol `viewer` (para probar el 403) |

## Datos

No tiene tablas todavía.

## Pruebas

`pnpm vitest run modules/identity`
