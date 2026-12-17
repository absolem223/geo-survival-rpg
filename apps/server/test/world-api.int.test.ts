/**
 * Integración: API + PostGIS real (Testcontainers), con el mismo rol reducido que usa Compose.
 * Los elementos OSM de este archivo son fixtures sintéticos, no datos reales de La Plata.
 */
import { readFile } from 'node:fs/promises';
import { createDb, createPool } from '@game/kernel';
import { insertOsmFeature, startTestDatabase, type TestDatabase } from '@game/testing';
import { WorldRepository, type WorldDb } from '@game/world';
import type { Kysely } from 'kysely';
import pg from 'pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { buildApp } from '../src/app';
import { MODULE_MIGRATIONS } from '../src/modules';
import { generateOpenApi } from '../scripts/openapi';

const ADMIN = 'test-admin-token-123456';
const VIEWER = 'test-viewer-token-123456';
const BBOX = '-57.98,-34.94,-57.93,-34.90';

let tdb: TestDatabase;
let db: Kysely<WorldDb>;
let app: Awaited<ReturnType<typeof buildApp>>;
const ids: Record<string, string> = {};

const auth = (t: string) => ({ authorization: `Bearer ${t}` });

beforeAll(async () => {
  tdb = await startTestDatabase(MODULE_MIGRATIONS);
  const fixtures = [
    { osmType: 'way', osmId: 1001, kind: 'building', name: 'Catedral fixture', tags: { amenity: 'place_of_worship', building: 'cathedral' }, wkt: 'POLYGON((-57.9565 -34.9225,-57.9555 -34.9225,-57.9555 -34.9215,-57.9565 -34.9215,-57.9565 -34.9225))' },
    { osmType: 'way', osmId: 1002, kind: 'park', name: 'Plaza fixture', tags: { leisure: 'park' }, wkt: 'POLYGON((-57.955 -34.921,-57.953 -34.921,-57.953 -34.919,-57.955 -34.919,-57.955 -34.921))' },
    { osmType: 'node', osmId: 1003, kind: 'poi', name: 'Escuela fixture', tags: { amenity: 'school' }, wkt: 'POINT(-57.950 -34.915)' },
    { osmType: 'node', osmId: 1004, kind: 'poi', name: 'Hospital fixture', tags: { amenity: 'hospital' }, wkt: 'POINT(-57.951 -34.916)' },
    { osmType: 'node', osmId: 1005, kind: 'poi', name: 'Panadería fixture', tags: { shop: 'bakery' }, wkt: 'POINT(-57.952 -34.917)' },
    { osmType: 'way', osmId: 1006, kind: 'building', name: null, tags: { building: 'house' }, wkt: 'POLYGON((-57.949 -34.914,-57.948 -34.914,-57.948 -34.913,-57.949 -34.913,-57.949 -34.914))' },
    { osmType: 'way', osmId: 1007, kind: 'building', name: 'Edificio fixture', tags: { building: 'apartments' }, wkt: 'POLYGON((-57.947 -34.912,-57.946 -34.912,-57.946 -34.911,-57.947 -34.911,-57.947 -34.912))' },
  ] as const;
  for (const f of fixtures) await insertOsmFeature(tdb.adminUrl, { ...f, tags: { ...f.tags } });

  // Seed con el rol de administración, como el servicio `migrate`/`seed` de Compose.
  const adminDb = createDb<WorldDb>(createPool(tdb.adminUrl, 2));
  const seeded = await new WorldRepository(adminDb).seedFromOsm();
  expect(seeded.inserted).toBe(6); // la casa sin nombre no se convierte en ubicación
  await adminDb.destroy();

  db = createDb<WorldDb>(createPool(tdb.apiUrl, 4));
  app = await buildApp({ db, devAdminToken: ADMIN, devViewerToken: VIEWER });
  const all = await app.inject({ url: `/api/v1/world/locations?bbox=${BBOX}` });
  for (const f of all.json().features) ids[f.properties.originalName ?? 'sin-nombre'] = f.id;
});

afterAll(async () => {
  await app?.close();
  await db?.destroy();
  await tdb?.stop();
});

describe('salud', () => {
  it('/health y /ready responden OK', async () => {
    expect((await app.inject({ url: '/health' })).statusCode).toBe(200);
    const ready = await app.inject({ url: '/ready' });
    expect(ready.statusCode).toBe(200);
    expect(ready.json().checks.database.ok).toBe(true);
  });
});

describe('consultas', () => {
  it('lista ubicaciones del bbox y filtra por categoría', async () => {
    const res = await app.inject({ url: `/api/v1/world/locations?bbox=${BBOX}&category=historic_structure` });
    expect(res.statusCode).toBe(200);
    expect(res.json().features.map((f: { properties: { originalName: string } }) => f.properties.originalName)).toEqual(['Catedral fixture']);
  });
  it('rechaza bbox gigantes', async () => {
    expect((await app.inject({ url: '/api/v1/world/locations?bbox=-60,-36,-56,-33' })).statusCode).toBe(400);
  });
  it('el detalle trae la información OSM original', async () => {
    const res = await app.inject({ url: `/api/v1/world/locations/${ids['Catedral fixture']}` });
    expect(res.json().original).toMatchObject({ osmType: 'way', osmId: '1001', name: 'Catedral fixture', category: 'amenity=place_of_worship' });
  });
  it('osm-features devuelve los elementos reales por tipo', async () => {
    const res = await app.inject({ url: `/api/v1/world/osm-features?bbox=${BBOX}&kind=poi` });
    expect(res.json().features).toHaveLength(3);
  });
});

describe('seguridad de lugares', () => {
  it('escuelas, hospitales y viviendas quedan marcados como sensibles', async () => {
    for (const name of ['Escuela fixture', 'Hospital fixture', 'Edificio fixture']) {
      const d = (await app.inject({ url: `/api/v1/world/locations/${ids[name]}` })).json();
      expect(d.safety.sensitive, name).toBe(true);
      expect(d.fiction.category, name).toBe('protected_zone');
    }
  });
  it.each(['food_supply_point', 'encounter_zone'])('la API no deja convertir una escuela en %s', async (category) => {
    const res = await app.inject({ method: 'PATCH', url: `/api/v1/world/locations/${ids['Escuela fixture']}/fiction`, headers: auth(ADMIN), payload: { category } });
    expect(res.statusCode).toBe(422);
    expect(res.json().error).toBe('world.sensitive_location');
  });
  it('la base también lo impide aunque se saltee la API (CHECK constraint)', async () => {
    const client = new pg.Client({ connectionString: tdb.apiUrl });
    await client.connect();
    await expect(
      client.query(`UPDATE world.locations SET category = 'encounter_zone' WHERE id = $1`, [ids['Hospital fixture']]),
    ).rejects.toThrow(/sensitive_not_loot_or_combat/);
    await client.end();
  });
  it('el rol de la API no puede escribir datos OSM ni borrar auditoría', async () => {
    const client = new pg.Client({ connectionString: tdb.apiUrl });
    await client.connect();
    await expect(client.query(`DELETE FROM osm.features`)).rejects.toThrow(/permission denied/);
    await expect(client.query(`DELETE FROM world.location_audit`)).rejects.toThrow(/permission denied/);
    await expect(client.query(`UPDATE world.location_audit SET actor = 'x'`)).rejects.toThrow(/permission denied/);
    await client.end();
  });
});

describe('edición de ficción', () => {
  const url = () => `/api/v1/world/locations/${ids['Catedral fixture']}/fiction`;
  const body = { name: 'Santuario de la Perpetuidad', category: 'historic_structure', risk: 'extreme' };

  it('401 sin token y 403 con rol viewer', async () => {
    expect((await app.inject({ method: 'PATCH', url: url(), payload: body })).statusCode).toBe(401);
    expect((await app.inject({ method: 'PATCH', url: url(), headers: auth(VIEWER), payload: body })).statusCode).toBe(403);
  });
  it('valida el cuerpo con el contrato', async () => {
    const res = await app.inject({ method: 'PATCH', url: url(), headers: auth(ADMIN), payload: { risk: 'muy-alto' } });
    expect(res.statusCode).toBe(400);
  });
  it('el admin renombra la Catedral, cambia riesgo y queda auditado', async () => {
    const res = await app.inject({ method: 'PATCH', url: url(), headers: auth(ADMIN), payload: body });
    expect(res.statusCode).toBe(200);
    expect(res.json().fiction).toMatchObject({ name: 'Santuario de la Perpetuidad', risk: 'extreme' });
    expect(res.json().updatedBy).toBe('dev-admin');

    const audit = (await app.inject({ url: `/api/v1/world/locations/${ids['Catedral fixture']}/audit` })).json();
    expect(audit.entries[0]).toMatchObject({
      actor: 'dev-admin',
      action: 'fiction.updated',
      changes: { name: { from: 'Vestigios de Catedral fixture', to: 'Santuario de la Perpetuidad' }, risk: { from: 'high', to: 'extreme' } },
    });
  });
  it('volver a correr el seed no pisa las ediciones', async () => {
    const adminDb = createDb<WorldDb>(createPool(tdb.adminUrl, 1));
    expect((await new WorldRepository(adminDb).seedFromOsm()).inserted).toBe(0);
    await adminDb.destroy();
    const d = (await app.inject({ url: `/api/v1/world/locations/${ids['Catedral fixture']}` })).json();
    expect(d.fiction.name).toBe('Santuario de la Perpetuidad');
  });
});

describe('contratos', () => {
  it('packages/contracts/openapi/openapi.json está al día con el código', async () => {
    const committed = await readFile(new URL('../../../packages/contracts/openapi/openapi.json', import.meta.url), 'utf8');
    expect(await generateOpenApi()).toBe(committed);
  });
});
