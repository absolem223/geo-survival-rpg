/** M03 World & Geospatial — API pública del módulo. */
import { fileURLToPath } from 'node:url';

export { worldRoutes, type WorldRoutesOptions } from './http/routes';
export { WorldRepository, type Bbox } from './infra/repository';
export type { WorldDb } from './infra/db';
export { classify, sensitiveReason, hasPublicAccess, type OsmElement, type LocationDraft } from './domain/classify';
export { assertFictionAllowed, WorldRuleError } from './domain/rules';

/** Carpeta de migraciones SQL del módulo (las aplica el runner de apps/server). */
export const worldMigrationsDir = fileURLToPath(new URL('../migrations', import.meta.url));
