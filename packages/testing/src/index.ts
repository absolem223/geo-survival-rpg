/** Utilidades de prueba compartidas: PostGIS real en contenedor con roles y migraciones aplicadas. */
import { bootstrap, runMigrations, type ModuleMigrations } from '@game/kernel';
import { PostgreSqlContainer, type StartedPostgreSqlContainer } from '@testcontainers/postgresql';
import pg from 'pg';

export const POSTGIS_IMAGE = 'postgis/postgis:16-3.5';
const API_PASSWORD = 'test-api-password';

export interface TestDatabase {
  container: StartedPostgreSqlContainer;
  adminUrl: string;
  /** Conexión con el rol de la API (permisos reducidos), igual que en Compose. */
  apiUrl: string;
  stop(): Promise<void>;
}

export async function startTestDatabase(modules: ModuleMigrations[]): Promise<TestDatabase> {
  const container = await new PostgreSqlContainer(POSTGIS_IMAGE).withDatabase('game').start();
  const adminUrl = container.getConnectionUri();
  const client = new pg.Client({ connectionString: adminUrl });
  await client.connect();
  try {
    await bootstrap(client, API_PASSWORD);
    await runMigrations(client, modules);
  } finally {
    await client.end();
  }
  const u = new URL(adminUrl);
  u.username = 'game_api';
  u.password = API_PASSWORD;
  return { container, adminUrl, apiUrl: u.toString(), stop: async () => void (await container.stop()) };
}

/** Inserta un elemento OSM de prueba (con rol admin, como lo haría tools/osm-import). */
export async function insertOsmFeature(
  adminUrl: string,
  f: { osmType: 'node' | 'way' | 'relation'; osmId: number; kind: string; name: string | null; tags: Record<string, string>; wkt: string },
) {
  const client = new pg.Client({ connectionString: adminUrl });
  await client.connect();
  try {
    await client.query(
      'INSERT INTO osm.features (osm_type, osm_id, kind, name, tags, geom) VALUES ($1, $2, $3, $4, $5, ST_GeomFromText($6, 4326))',
      [f.osmType, f.osmId, f.kind, f.name, JSON.stringify(f.tags), f.wkt],
    );
  } finally {
    await client.end();
  }
}
