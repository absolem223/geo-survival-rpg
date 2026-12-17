/**
 * Transforma un elemento OSM real en una ubicación ficticia por defecto.
 * Reglas puras (sin I/O). Las reglas de seguridad (GDD §15) van primero y no se pueden saltear.
 */
import type { Condition, GameCategory, Risk, Vegetation } from '@game/contracts';

export interface OsmElement {
  osmType: 'node' | 'way' | 'relation';
  osmId: string;
  name: string | null;
  tags: Record<string, string>;
}

export interface LocationDraft {
  originalCategory: string;
  fictionName: string;
  category: GameCategory;
  condition: Condition;
  vegetation: Vegetation;
  risk: Risk;
  sensitive: boolean;
  sensitiveReason: string | null;
  publicAccess: boolean;
}

const RESIDENTIAL_BUILDINGS = new Set([
  'house', 'residential', 'apartments', 'detached', 'semidetached_house', 'terrace', 'dormitory', 'bungalow',
]);
const SCHOOL_AMENITIES = new Set(['school', 'kindergarten', 'childcare']);
const HEALTH_AMENITIES = new Set(['hospital', 'clinic']);
const EMERGENCY_AMENITIES = new Set(['police', 'fire_station', 'prison']);

/** Devuelve el motivo si el lugar es sensible, o null. */
export function sensitiveReason(tags: Record<string, string>): string | null {
  if (SCHOOL_AMENITIES.has(tags.amenity ?? '') || tags.building === 'school' || tags.building === 'kindergarten') {
    return 'Escuela o jardín de infantes';
  }
  if (
    HEALTH_AMENITIES.has(tags.amenity ?? '') ||
    tags.healthcare === 'hospital' ||
    tags.healthcare === 'clinic' ||
    tags.building === 'hospital'
  ) {
    return 'Hospital o centro de salud';
  }
  if (EMERGENCY_AMENITIES.has(tags.amenity ?? '')) return 'Servicio de emergencia o seguridad';
  if (RESIDENTIAL_BUILDINGS.has(tags.building ?? '')) return 'Vivienda privada';
  return null;
}

/** Se puede interactuar con el lugar desde la vía pública. */
export function hasPublicAccess(tags: Record<string, string>): boolean {
  if (tags.access === 'private' || tags.access === 'no') return false;
  if (RESIDENTIAL_BUILDINGS.has(tags.building ?? '')) return false;
  return true;
}

/** Etiqueta OSM principal, por ejemplo "amenity=place_of_worship". */
export function primaryTag(tags: Record<string, string>): string {
  for (const key of ['historic', 'amenity', 'shop', 'tourism', 'leisure', 'railway', 'public_transport', 'healthcare', 'office', 'craft', 'landuse', 'natural', 'place', 'building']) {
    const value = tags[key];
    if (value) return `${key}=${value}`;
  }
  return 'unknown';
}

const FOOD_SHOPS = new Set(['bakery', 'pastry', 'butcher', 'greengrocer', 'supermarket', 'deli', 'cheese', 'frozen_food', 'beverages']);
const FOOD_AMENITIES = new Set(['restaurant', 'cafe', 'fast_food', 'bar', 'pub', 'ice_cream', 'food_court']);
const TRADE_SHOPS = new Set(['kiosk', 'convenience', 'newsagent', 'general', 'variety_store']);
const MATERIAL_SHOPS = new Set(['hardware', 'doityourself', 'building_materials', 'trade', 'electrical', 'electronics']);
const KNOWLEDGE_AMENITIES = new Set(['university', 'college', 'library', 'research_institute']);

const isPlaza = (el: OsmElement) =>
  el.tags.place === 'square' || (el.tags.leisure === 'park' && /^plaza\b/i.test(el.name ?? ''));

const isHistoric = (t: Record<string, string>) =>
  Boolean(t.historic) ||
  t.building === 'cathedral' ||
  t.building === 'church' ||
  t.amenity === 'place_of_worship' ||
  t.tourism === 'attraction' ||
  t.tourism === 'museum';

type Rule = Omit<LocationDraft, 'originalCategory' | 'sensitive' | 'sensitiveReason' | 'publicAccess'>;

function gameRule(el: OsmElement): Rule {
  const t = el.tags;
  const n = el.name;
  const named = (prefix: string, fallback: string) => (n ? `${prefix} ${n}` : fallback);

  if (isHistoric(t)) {
    return { category: 'historic_structure', fictionName: named('Vestigios de', 'Vestigio antiguo'), condition: 'deteriorated', vegetation: 'high', risk: 'high' };
  }
  if (t.railway === 'station' || t.public_transport === 'station' || t.amenity === 'bus_station') {
    return { category: 'transit_hub', fictionName: named('Nodo de tránsito', 'Nodo de tránsito'), condition: 'deteriorated', vegetation: 'medium', risk: 'medium' };
  }
  if (isPlaza(el)) {
    return { category: 'natural_resource_area', fictionName: named('Claro de', 'Claro silvestre'), condition: 'preserved', vegetation: 'overgrown', risk: 'low' };
  }
  if (t.leisure === 'park') {
    return { category: 'recovery_area', fictionName: named('Refugio verde', 'Refugio verde'), condition: 'preserved', vegetation: 'overgrown', risk: 'low' };
  }
  if (t.leisure === 'garden' || t.leisure === 'nature_reserve' || t.landuse === 'forest' || t.natural === 'wood') {
    return { category: 'natural_resource_area', fictionName: named('Arboleda', 'Arboleda salvaje'), condition: 'preserved', vegetation: 'overgrown', risk: 'low' };
  }
  if (KNOWLEDGE_AMENITIES.has(t.amenity ?? '')) {
    return { category: 'knowledge_center', fictionName: named('Archivo de', 'Archivo olvidado'), condition: 'deteriorated', vegetation: 'medium', risk: 'medium' };
  }
  if (TRADE_SHOPS.has(t.shop ?? '')) {
    return { category: 'npc_trading_post', fictionName: 'Puesto de trueque', condition: 'deteriorated', vegetation: 'low', risk: 'low' };
  }
  if (FOOD_SHOPS.has(t.shop ?? '') || FOOD_AMENITIES.has(t.amenity ?? '')) {
    return { category: 'food_supply_point', fictionName: 'Despensa abandonada', condition: 'deteriorated', vegetation: 'medium', risk: 'medium' };
  }
  if (t.amenity === 'fuel') {
    return { category: 'industrial_resources', fictionName: 'Surtidor abandonado', condition: 'ruined', vegetation: 'medium', risk: 'medium' };
  }
  if (MATERIAL_SHOPS.has(t.shop ?? '') || t.building === 'warehouse' || t.building === 'industrial') {
    return { category: 'materials_depot', fictionName: 'Depósito de materiales', condition: 'deteriorated', vegetation: 'low', risk: 'medium' };
  }
  return { category: 'landmark', fictionName: n ?? 'Punto de referencia', condition: 'deteriorated', vegetation: 'medium', risk: 'low' };
}

/** Ubicación ficticia por defecto para un elemento OSM. */
export function classify(el: OsmElement): LocationDraft {
  const reason = sensitiveReason(el.tags);
  const publicAccess = hasPublicAccess(el.tags);
  const base = {
    originalCategory: primaryTag(el.tags),
    sensitive: reason !== null,
    sensitiveReason: reason,
    publicAccess,
  };
  if (reason !== null) {
    // Los lugares sensibles no revelan su nombre real en la capa de juego ni pueden ser zonas de saqueo o combate.
    return { ...base, category: 'protected_zone', fictionName: 'Zona protegida', condition: 'preserved', vegetation: 'medium', risk: 'low' };
  }
  const rule = gameRule(el);
  if (!publicAccess && (rule.category === 'food_supply_point' || rule.category === 'materials_depot' || rule.category === 'industrial_resources')) {
    return { ...base, ...rule, category: 'landmark' };
  }
  return { ...base, ...rule };
}
