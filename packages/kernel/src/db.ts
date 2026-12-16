import { Kysely, PostgresDialect } from 'kysely';
import pg from 'pg';

// bigint (int8) como string para no perder precisión en IDs de OSM.
pg.types.setTypeParser(20, (v) => v);

export function createPool(connectionString: string, max = 10) {
  return new pg.Pool({ connectionString, max });
}

export function createDb<T>(pool: pg.Pool): Kysely<T> {
  return new Kysely<T>({ dialect: new PostgresDialect({ pool }) });
}
