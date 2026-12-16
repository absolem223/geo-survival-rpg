/** Bootstrap de roles + migraciones de todos los módulos. Usa DATABASE_ADMIN_URL. */
import { bootstrap, runMigrations } from '@game/kernel';
import pg from 'pg';
import { MODULE_MIGRATIONS } from '../modules';

const adminUrl = process.env.DATABASE_ADMIN_URL;
const apiPassword = process.env.GAME_API_DB_PASSWORD;
if (!adminUrl || !apiPassword) throw new Error('Faltan DATABASE_ADMIN_URL o GAME_API_DB_PASSWORD');

const client = new pg.Client({ connectionString: adminUrl });
await client.connect();
try {
  await bootstrap(client, apiPassword);
  const applied = await runMigrations(client, MODULE_MIGRATIONS, (m) => console.log(m));
  console.log(applied.length ? `${applied.length} migraciones aplicadas` : 'base al día, sin migraciones pendientes');
} finally {
  await client.end();
}
