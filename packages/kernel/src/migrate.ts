/**
 * Runner de migraciones por módulo + bootstrap de roles.
 * Se ejecuta con credenciales de administrador (servicio `migrate` de Compose).
 */
import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import type pg from 'pg';

export interface ModuleMigrations {
  module: string;
  dir: string;
}

/**
 * Crea el rol de la API, el schema osm y una tabla osm.features vacía.
 * La tabla la recrea tools/osm-import (osm2pgsql flex) con la misma forma; ver tools/osm-import/flex.lua.
 */
export async function bootstrap(client: pg.ClientBase, apiPassword: string): Promise<void> {
  await client.query('CREATE EXTENSION IF NOT EXISTS postgis');
  const { rowCount } = await client.query(`SELECT 1 FROM pg_roles WHERE rolname = 'game_api'`);
  const pw = apiPassword.replaceAll("'", "''");
  if (!rowCount) {
    await client.query(`CREATE ROLE game_api LOGIN PASSWORD '${pw}'`);
  } else {
    await client.query(`ALTER ROLE game_api PASSWORD '${pw}'`);
  }
  await client.query(`
    CREATE SCHEMA IF NOT EXISTS osm;
    CREATE TABLE IF NOT EXISTS osm.features (
      osm_type text NOT NULL,
      osm_id   bigint NOT NULL,
      kind     text NOT NULL,
      name     text,
      tags     jsonb NOT NULL,
      geom     geometry(Geometry, 4326) NOT NULL
    );
    GRANT USAGE ON SCHEMA osm TO game_api;
    GRANT SELECT ON ALL TABLES IN SCHEMA osm TO game_api;
    ALTER DEFAULT PRIVILEGES IN SCHEMA osm GRANT SELECT ON TABLES TO game_api;
    CREATE TABLE IF NOT EXISTS public.schema_migrations (
      module text NOT NULL,
      name text NOT NULL,
      applied_at timestamptz NOT NULL DEFAULT now(),
      PRIMARY KEY (module, name)
    );
  `);
}

/** Aplica, en orden, las migraciones .sql pendientes de cada módulo. Cada archivo en su transacción. */
export async function runMigrations(client: pg.ClientBase, modules: ModuleMigrations[], log: (msg: string) => void = () => {}) {
  const applied: string[] = [];
  for (const m of modules) {
    const files = (await readdir(m.dir)).filter((f) => f.endsWith('.sql')).sort();
    for (const file of files) {
      const done = await client.query('SELECT 1 FROM public.schema_migrations WHERE module = $1 AND name = $2', [m.module, file]);
      if (done.rowCount) continue;
      const sqlText = await readFile(join(m.dir, file), 'utf8');
      await client.query('BEGIN');
      try {
        await client.query(sqlText);
        await client.query('INSERT INTO public.schema_migrations (module, name) VALUES ($1, $2)', [m.module, file]);
        await client.query('COMMIT');
      } catch (err) {
        await client.query('ROLLBACK');
        throw new Error(`Falló la migración ${m.module}/${file}: ${(err as Error).message}`);
      }
      applied.push(`${m.module}/${file}`);
      log(`migración aplicada: ${m.module}/${file}`);
    }
  }
  return applied;
}
