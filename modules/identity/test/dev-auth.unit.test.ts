import Fastify from 'fastify';
import { describe, expect, it } from 'vitest';
import { createDevAuth } from '../src/index';

const ADMIN = 'admin-token-0123456789';
const VIEWER = 'viewer-token-0123456789';

function app() {
  const auth = createDevAuth({ adminToken: ADMIN, viewerToken: VIEWER });
  const f = Fastify();
  f.post('/admin-only', { preHandler: auth.requireRole('admin') }, async (req) => ({ actor: req.actor }));
  return f;
}

describe('M01 dev auth', () => {
  it('rechaza tokens cortos al configurar', () => {
    expect(() => createDevAuth({ adminToken: 'short' })).toThrow();
  });
  it('401 sin token', async () => {
    const res = await app().inject({ method: 'POST', url: '/admin-only' });
    expect(res.statusCode).toBe(401);
  });
  it('401 con token inválido', async () => {
    const res = await app().inject({ method: 'POST', url: '/admin-only', headers: { authorization: 'Bearer nope-nope-nope-nope' } });
    expect(res.statusCode).toBe(401);
  });
  it('403 con rol viewer', async () => {
    const res = await app().inject({ method: 'POST', url: '/admin-only', headers: { authorization: `Bearer ${VIEWER}` } });
    expect(res.statusCode).toBe(403);
  });
  it('200 con rol admin', async () => {
    const res = await app().inject({ method: 'POST', url: '/admin-only', headers: { authorization: `Bearer ${ADMIN}` } });
    expect(res.statusCode).toBe(200);
    expect(res.json()).toEqual({ actor: { id: 'dev-admin', role: 'admin' } });
  });
});
