import { GAME_CATEGORIES, WORLD_ERRORS, type FictionPatch, type GameCategory } from '@game/contracts';

export class WorldRuleError extends Error {
  constructor(
    public readonly code: (typeof WORLD_ERRORS)[keyof typeof WORLD_ERRORS],
    message: string,
  ) {
    super(message);
  }
}

export interface SafetyState {
  category: GameCategory;
  sensitive: boolean;
  publicAccess: boolean;
}

/** Valida un cambio de ficción contra las reglas de seguridad. Lanza WorldRuleError si no se permite. */
export function assertFictionAllowed(current: SafetyState, patch: FictionPatch): void {
  const category = patch.category ?? current.category;
  const kind = GAME_CATEGORIES[category].kind;
  if (current.sensitive && (kind === 'loot' || kind === 'combat')) {
    throw new WorldRuleError(
      WORLD_ERRORS.SENSITIVE_LOCATION,
      'Un lugar sensible (escuela, hospital, vivienda, servicio de emergencia) no puede ser zona de saqueo ni de combate',
    );
  }
  if (kind === 'loot' && !current.publicAccess) {
    throw new WorldRuleError(WORLD_ERRORS.NO_PUBLIC_ACCESS, 'Un punto de saqueo tiene que ser accesible desde el espacio público');
  }
}

/** Diferencias campo a campo entre el estado actual y el parche. */
export function diffFiction<T extends Record<string, unknown>>(current: T, patch: Partial<T>) {
  const changes: Record<string, { from: unknown; to: unknown }> = {};
  for (const [key, to] of Object.entries(patch)) {
    if (to !== undefined && current[key] !== to) changes[key] = { from: current[key], to };
  }
  return changes;
}

/** bbox válido y acotado. */
export function parseBbox(raw: string, maxAreaDeg2: number): [number, number, number, number] | null {
  const parts = raw.split(',').map(Number);
  if (parts.length !== 4 || parts.some((n) => !Number.isFinite(n))) return null;
  const [minLon, minLat, maxLon, maxLat] = parts as [number, number, number, number];
  if (minLon >= maxLon || minLat >= maxLat) return null;
  if (minLon < -180 || maxLon > 180 || minLat < -90 || maxLat > 90) return null;
  if ((maxLon - minLon) * (maxLat - minLat) > maxAreaDeg2) return null;
  return [minLon, minLat, maxLon, maxLat];
}
