import swagger from '@fastify/swagger';
import type { TypeBoxTypeProvider } from '@fastify/type-provider-typebox';
import { HealthResponse, ReadyResponse } from '@game/contracts';
import { createDevAuth } from '@game/identity';
import { WorldRepository, worldRoutes, type WorldDb } from '@game/world';
import Fastify, { type FastifyServerOptions } from 'fastify';
import { sql, type Kysely } from 'kysely';

export interface AppDeps {
  db: Kysely<WorldDb>;
  devAdminToken: string;
  devViewerToken?: string | undefined;
  tilesHealthUrl?: string | undefined;
  logger?: FastifyServerOptions['logger'];
}

export async function buildApp(deps: AppDeps) {
  const app = Fastify({
    logger: deps.logger ?? false,
    ajv: { customOptions: { removeAdditional: false, coerceTypes: 'array' } },
  }).withTypeProvider<TypeBoxTypeProvider>();

  await app.register(swagger, {
    openapi: {
      openapi: '3.1.0',
      info: { title: 'Geo Survival RPG API', version: '0.1.0', description: 'Prototipo: mundo de La Plata (M03) y salud del sistema.' },
      components: { securitySchemes: { bearerAuth: { type: 'http', scheme: 'bearer', description: 'Token de desarrollo (M01 dev-only)' } } },
    },
  });

  const startedAt = Date.now();
  app.get('/health', { schema: { tags: ['system'], response: { 200: HealthResponse } } }, async () => ({
    status: 'ok' as const,
    uptimeSeconds: Math.round((Date.now() - startedAt) / 1000),
  }));

  app.get('/ready', { schema: { tags: ['system'], response: { 200: ReadyResponse, 503: ReadyResponse } } }, async (_req, reply) => {
    const checks: ReadyResponse['checks'] = {};
    try {
      await sql`SELECT 1`.execute(deps.db);
      checks.database = { ok: true };
    } catch (err) {
      checks.database = { ok: false, detail: (err as Error).message };
    }
    if (checks.database.ok) {
      try {
        const r = await sql<{ n: string }>`SELECT count(*)::text AS n FROM world.locations`.execute(deps.db);
        checks.worldSchema = { ok: true, detail: `${r.rows[0]?.n ?? 0} ubicaciones` };
      } catch (err) {
        checks.worldSchema = { ok: false, detail: `migraciones pendientes: ${(err as Error).message}` };
      }
      try {
        const r = await sql<{ n: string }>`SELECT count(*)::text AS n FROM osm.features`.execute(deps.db);
        // Informativo: sin datos OSM la API funciona, pero el mapa está vacío.
        checks.osmData = { ok: true, detail: `${r.rows[0]?.n ?? 0} elementos OSM` };
      } catch (err) {
        checks.osmData = { ok: false, detail: (err as Error).message };
      }
    }
    if (deps.tilesHealthUrl) {
      try {
        const res = await fetch(deps.tilesHealthUrl, { method: 'HEAD', signal: AbortSignal.timeout(3000) });
        checks.tiles = { ok: res.ok, detail: `HTTP ${res.status}` };
      } catch (err) {
        checks.tiles = { ok: false, detail: (err as Error).message };
      }
    }
    const ready = Object.values(checks).every((c) => c.ok);
    return reply.code(ready ? 200 : 503).send({ status: ready ? 'ready' : 'not_ready', checks });
  });

  const auth = createDevAuth({ adminToken: deps.devAdminToken, viewerToken: deps.devViewerToken });
  await app.register(worldRoutes, {
    prefix: '/api/v1/world',
    repo: new WorldRepository(deps.db),
    requireAdmin: auth.requireRole('admin'),
  });

  return app;
}
