/** Crea las ubicaciones ficticias por defecto desde osm.features (idempotente). */
import { createDb, createPool } from '@game/kernel';
import { WorldRepository, type WorldDb } from '@game/world';

const url = process.env.DATABASE_ADMIN_URL ?? process.env.DATABASE_URL;
if (!url) throw new Error('Falta DATABASE_ADMIN_URL o DATABASE_URL');
const db = createDb<WorldDb>(createPool(url, 2));
try {
  const r = await new WorldRepository(db).seedFromOsm();
  console.log(`seed: ${r.candidates} candidatos OSM, ${r.inserted} ubicaciones nuevas`);
} finally {
  await db.destroy();
}
