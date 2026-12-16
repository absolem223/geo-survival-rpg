/** Genera packages/contracts/openapi/openapi.json desde los esquemas TypeBox registrados. */
import { writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { Kysely, DummyDriver, PostgresAdapter, PostgresIntrospector, PostgresQueryCompiler } from 'kysely';
import type { WorldDb } from '@game/world';
import { buildApp } from '../src/app';

export async function generateOpenApi() {
  const db = new Kysely<WorldDb>({
    dialect: {
      createAdapter: () => new PostgresAdapter(),
      createDriver: () => new DummyDriver(),
      createIntrospector: (d) => new PostgresIntrospector(d),
      createQueryCompiler: () => new PostgresQueryCompiler(),
    },
  });
  const app = await buildApp({ db, devAdminToken: 'openapi-generation-only' });
  await app.ready();
  const doc = app.swagger();
  await app.close();
  return `${JSON.stringify(doc, null, 2)}\n`;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const out = fileURLToPath(new URL('../../../packages/contracts/openapi/openapi.json', import.meta.url));
  await writeFile(out, await generateOpenApi());
  console.log(`OpenAPI escrito en ${out}`);
}
