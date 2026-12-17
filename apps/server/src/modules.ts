/** Registro de módulos de backend con migraciones, en orden de dependencia. */
import type { ModuleMigrations } from '@game/kernel';
import { worldMigrationsDir } from '@game/world';

export const MODULE_MIGRATIONS: ModuleMigrations[] = [{ module: 'world', dir: worldMigrationsDir }];
