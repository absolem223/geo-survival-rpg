import { readFileSync } from 'node:fs';
import { COMBAT_CATEGORIES, GAME_CATEGORY_IDS, LOOT_CATEGORIES, WORLD_ERRORS } from '@game/contracts';
import { describe, expect, it } from 'vitest';
import { assertFictionAllowed, diffFiction, parseBbox, WorldRuleError } from '../src/domain/rules';

const expectRule = (fn: () => void, code: string) => {
  try {
    fn();
    expect.fail('debía lanzar WorldRuleError');
  } catch (e) {
    expect(e).toBeInstanceOf(WorldRuleError);
    expect((e as WorldRuleError).code).toBe(code);
  }
};

describe('assertFictionAllowed', () => {
  const sensitive = { category: 'protected_zone' as const, sensitive: true, publicAccess: true };
  it.each([...LOOT_CATEGORIES, ...COMBAT_CATEGORIES])('un lugar sensible no puede pasar a %s', (category) => {
    expectRule(() => assertFictionAllowed(sensitive, { category }), WORLD_ERRORS.SENSITIVE_LOCATION);
  });
  it('un lugar sensible sí puede cambiar de nombre o a otra categoría neutral', () => {
    expect(() => assertFictionAllowed(sensitive, { name: 'Refugio', category: 'landmark' })).not.toThrow();
  });
  it.each(LOOT_CATEGORIES)('%s exige acceso desde el espacio público', (category) => {
    expectRule(
      () => assertFictionAllowed({ category: 'landmark', sensitive: false, publicAccess: false }, { category }),
      WORLD_ERRORS.NO_PUBLIC_ACCESS,
    );
  });
  it('un lugar público no sensible puede ser zona de encuentros', () => {
    expect(() => assertFictionAllowed({ category: 'landmark', sensitive: false, publicAccess: true }, { category: 'encounter_zone' })).not.toThrow();
  });
});

describe('diffFiction', () => {
  it('solo registra lo que cambió', () => {
    expect(diffFiction({ name: 'A', risk: 'low' }, { name: 'A', risk: 'high' })).toEqual({ risk: { from: 'low', to: 'high' } });
  });
});

describe('parseBbox', () => {
  it('acepta un bbox de La Plata', () => expect(parseBbox('-57.97,-34.93,-57.94,-34.91', 0.05)).not.toBeNull());
  it('rechaza bbox invertidos o enormes', () => {
    expect(parseBbox('-57.94,-34.91,-57.97,-34.93', 0.05)).toBeNull();
    expect(parseBbox('-60,-36,-56,-33', 0.05)).toBeNull();
  });
});

describe('contrato vs. base de datos', () => {
  const sql = readFileSync(new URL('../migrations/0001_world_locations.sql', import.meta.url), 'utf8');
  it('la migración acepta exactamente las categorías del contrato', () => {
    const block = sql.match(/category\s+text NOT NULL CHECK \(category IN \(([\s\S]*?)\)\)/)?.[1] ?? '';
    const ids = [...block.matchAll(/'([a-z_]+)'/g)].map((m) => m[1]).sort();
    expect(ids).toEqual([...GAME_CATEGORY_IDS].sort());
  });
  it('el CHECK de lugares sensibles cubre todas las categorías de saqueo y combate', () => {
    const block = sql.match(/sensitive_not_loot_or_combat CHECK \(([\s\S]*?)\)\)/)?.[1] ?? '';
    const ids = [...block.matchAll(/'([a-z_]+)'/g)].map((m) => m[1]).sort();
    expect(ids).toEqual([...LOOT_CATEGORIES, ...COMBAT_CATEGORIES].sort());
  });
});
