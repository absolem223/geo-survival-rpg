import { describe, expect, it } from 'vitest';
import { classify, type OsmElement } from '../src/domain/classify';

const el = (tags: Record<string, string>, name: string | null = null): OsmElement => ({ osmType: 'way', osmId: '1', name, tags });

describe('classify: reglas de seguridad (GDD §15)', () => {
  it.each([
    [{ amenity: 'school' }, 'Escuela'],
    [{ amenity: 'kindergarten' }, 'Escuela'],
    [{ building: 'school' }, 'Escuela'],
    [{ amenity: 'hospital' }, 'Hospital'],
    [{ amenity: 'clinic' }, 'Hospital'],
    [{ healthcare: 'hospital' }, 'Hospital'],
    [{ building: 'hospital' }, 'Hospital'],
    [{ building: 'house' }, 'Vivienda'],
    [{ building: 'apartments' }, 'Vivienda'],
    [{ building: 'residential' }, 'Vivienda'],
    [{ amenity: 'police' }, 'emergencia'],
  ])('%o es sensible y queda como zona protegida', (tags, reason) => {
    const d = classify(el(tags, 'Lugar real'));
    expect(d.sensitive).toBe(true);
    expect(d.sensitiveReason).toContain(reason);
    expect(d.category).toBe('protected_zone');
    // No se expone el nombre real de lugares sensibles en la capa de juego.
    expect(d.fictionName).toBe('Zona protegida');
  });

  it('una panadería dentro de un edificio residencial no se vuelve punto de saqueo', () => {
    const d = classify(el({ shop: 'bakery', building: 'apartments' }));
    expect(d.sensitive).toBe(true);
    expect(d.category).not.toBe('food_supply_point');
  });

  it('un comercio con access=private no puede ser saqueo', () => {
    const d = classify(el({ shop: 'bakery', access: 'private' }));
    expect(d.publicAccess).toBe(false);
    expect(d.category).toBe('landmark');
  });
});

describe('classify: transformación ficticia por defecto', () => {
  it('la Catedral es estructura histórica de riesgo alto', () => {
    const d = classify(el({ amenity: 'place_of_worship', building: 'cathedral', religion: 'christian' }, 'Catedral de La Plata'));
    expect(d).toMatchObject({ category: 'historic_structure', risk: 'high', vegetation: 'high', sensitive: false });
    expect(d.originalCategory).toBe('amenity=place_of_worship');
  });
  it('Plaza Moreno es zona natural y de recursos', () => {
    expect(classify(el({ leisure: 'park' }, 'Plaza Moreno')).category).toBe('natural_resource_area');
  });
  it('un parque es zona de recuperación', () => {
    expect(classify(el({ leisure: 'park' }, 'Paseo del Bosque')).category).toBe('recovery_area');
  });
  it('panadería → abastecimiento alimentario', () => {
    expect(classify(el({ shop: 'bakery' })).category).toBe('food_supply_point');
  });
  it('kiosco → puesto comercial NPC', () => {
    expect(classify(el({ shop: 'kiosk' })).category).toBe('npc_trading_post');
  });
  it('estación de tren → nodo de tránsito', () => {
    expect(classify(el({ railway: 'station' }, 'La Plata')).category).toBe('transit_hub');
  });
  it('estación de servicio → recursos industriales', () => {
    expect(classify(el({ amenity: 'fuel' })).category).toBe('industrial_resources');
  });
  it('universidad → centro de conocimiento (no es sensible)', () => {
    const d = classify(el({ amenity: 'university' }, 'UNLP'));
    expect(d.category).toBe('knowledge_center');
    expect(d.sensitive).toBe(false);
  });
});
