import { createDb, createPool } from '@game/kernel';
import type { WorldDb } from '@game/world';
import { buildApp } from './app';
import { loadConfig } from './config';

const config = loadConfig();
const pool = createPool(config.databaseUrl);
const db = createDb<WorldDb>(pool);
const app = await buildApp({
  db,
  devAdminToken: config.devAdminToken,
  devViewerToken: config.devViewerToken,
  tilesHealthUrl: config.tilesHealthUrl,
  logger: { level: config.logLevel, redact: ['req.headers.authorization'] },
});

const shutdown = async (signal: string) => {
  app.log.info({ signal }, 'apagando');
  await app.close();
  await db.destroy();
  process.exit(0);
};
process.on('SIGTERM', () => void shutdown('SIGTERM'));
process.on('SIGINT', () => void shutdown('SIGINT'));

await app.listen({ port: config.port, host: config.host });
