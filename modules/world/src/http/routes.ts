import type { FastifyPluginAsyncTypebox } from '@fastify/type-provider-typebox';
import {
  AuditList,
  ErrorResponse,
  FictionPatch,
  LocationCollection,
  LocationDetail,
  LocationIdParams,
  LocationsQuery,
  OsmFeatureCollection,
  OsmFeaturesQuery,
  WORLD_ERRORS,
} from '@game/contracts';
import type {} from '@game/identity'; // trae la extensión de FastifyRequest con `actor`
import type { preHandlerAsyncHookHandler } from 'fastify';
import { parseBbox, WorldRuleError } from '../domain/rules';
import type { WorldRepository } from '../infra/repository';

export interface WorldRoutesOptions {
  repo: WorldRepository;
  requireAdmin: preHandlerAsyncHookHandler;
  /** Área máxima de bbox en grados² (protege la base de consultas enormes). */
  maxBboxAreaDeg2?: number;
  maxFeatures?: number;
}

export const worldRoutes: FastifyPluginAsyncTypebox<WorldRoutesOptions> = async (app, opts) => {
  const { repo } = opts;
  const maxArea = opts.maxBboxAreaDeg2 ?? 0.05;
  const maxFeatures = opts.maxFeatures ?? 2000;
  const tag = ['world'];

  const badBbox = { error: WORLD_ERRORS.BBOX_TOO_LARGE, message: `bbox inválido o mayor a ${maxArea} grados²` };

  app.get(
    '/locations',
    { schema: { tags: tag, summary: 'Ubicaciones ficticias en un bbox', querystring: LocationsQuery, response: { 200: LocationCollection, 400: ErrorResponse } } },
    async (req, reply) => {
      const bbox = parseBbox(req.query.bbox, maxArea);
      if (!bbox) return reply.code(400).send(badBbox);
      return repo.findInBbox(bbox, req.query.category, maxFeatures);
    },
  );

  app.get(
    '/locations/:id',
    { schema: { tags: tag, summary: 'Detalle de una ubicación: datos OSM originales y ficción', params: LocationIdParams, response: { 200: LocationDetail, 404: ErrorResponse } } },
    async (req, reply) => {
      const loc = await repo.findById(req.params.id);
      if (!loc) return reply.code(404).send({ error: WORLD_ERRORS.NOT_FOUND, message: 'Ubicación inexistente' });
      return loc;
    },
  );

  app.patch(
    '/locations/:id/fiction',
    {
      preHandler: opts.requireAdmin,
      schema: {
        tags: tag,
        summary: 'Editar la ficción de una ubicación (rol admin, auditado)',
        security: [{ bearerAuth: [] }],
        params: LocationIdParams,
        body: FictionPatch,
        response: { 200: LocationDetail, 401: ErrorResponse, 403: ErrorResponse, 404: ErrorResponse, 422: ErrorResponse },
      },
    },
    async (req, reply) => {
      try {
        const loc = await repo.updateFiction(req.params.id, req.body, req.actor!.id);
        if (!loc) return reply.code(404).send({ error: WORLD_ERRORS.NOT_FOUND, message: 'Ubicación inexistente' });
        req.log.info({ locationId: loc.id, actor: req.actor!.id, fields: Object.keys(req.body) }, 'world.location.fiction_updated');
        return loc;
      } catch (err) {
        if (err instanceof WorldRuleError) return reply.code(422).send({ error: err.code, message: err.message });
        throw err;
      }
    },
  );

  app.get(
    '/locations/:id/audit',
    { schema: { tags: tag, summary: 'Historial de cambios de una ubicación', params: LocationIdParams, response: { 200: AuditList } } },
    async (req) => repo.auditFor(req.params.id),
  );

  app.get(
    '/osm-features',
    { schema: { tags: tag, summary: 'Elementos OSM reales (sin capa ficticia) en un bbox', querystring: OsmFeaturesQuery, response: { 200: OsmFeatureCollection, 400: ErrorResponse } } },
    async (req, reply) => {
      const bbox = parseBbox(req.query.bbox, maxArea);
      if (!bbox) return reply.code(400).send(badBbox);
      return repo.osmFeaturesInBbox(bbox, req.query.kind, maxFeatures);
    },
  );
};
