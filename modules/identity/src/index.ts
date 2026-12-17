/**
 * M01 Identity — autenticación SOLO PARA DESARROLLO.
 *
 * Resuelve un actor a partir de un token Bearer configurado por variables de entorno.
 * No es Google OIDC (eso llega en la Fase 2) y no debe exponerse a internet.
 */
import { timingSafeEqual } from 'node:crypto';
import type { FastifyReply, FastifyRequest, preHandlerAsyncHookHandler } from 'fastify';

export type Role = 'admin' | 'viewer';
export interface Actor {
  id: string;
  role: Role;
}

export interface DevAuthConfig {
  adminToken: string;
  viewerToken?: string | undefined;
}

const safeEqual = (a: string, b: string) => {
  const ab = Buffer.from(a);
  const bb = Buffer.from(b);
  return ab.length === bb.length && timingSafeEqual(ab, bb);
};

export function createDevAuth(config: DevAuthConfig) {
  if (config.adminToken.length < 16) {
    throw new Error('DEV_ADMIN_TOKEN debe tener al menos 16 caracteres');
  }

  const resolveActor = (req: FastifyRequest): Actor | null => {
    const header = req.headers.authorization;
    if (!header?.startsWith('Bearer ')) return null;
    const token = header.slice('Bearer '.length).trim();
    if (safeEqual(token, config.adminToken)) return { id: 'dev-admin', role: 'admin' };
    if (config.viewerToken && safeEqual(token, config.viewerToken)) return { id: 'dev-viewer', role: 'viewer' };
    return null;
  };

  /** preHandler que exige un rol. 401 sin credenciales válidas, 403 sin el rol. */
  const requireRole =
    (role: Role): preHandlerAsyncHookHandler =>
    async (req: FastifyRequest, reply: FastifyReply) => {
      const actor = resolveActor(req);
      if (!actor) {
        return reply.code(401).send({ error: 'identity.unauthenticated', message: 'Falta un token válido' });
      }
      if (actor.role !== role) {
        return reply.code(403).send({ error: 'identity.forbidden', message: `Se requiere el rol ${role}` });
      }
      req.actor = actor;
    };

  return { resolveActor, requireRole };
}

declare module 'fastify' {
  interface FastifyRequest {
    actor?: Actor;
  }
}
