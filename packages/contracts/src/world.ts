/**
 * Contratos HTTP de M03 (World & Geospatial), versión v1.
 * Fuente única de verdad: de estos esquemas salen los tipos TS, la validación
 * en Fastify y el OpenAPI publicado en packages/contracts/openapi/openapi.json.
 */
import { Type, type Static } from '@sinclair/typebox';

/** Categorías de juego. `kind` dice si la categoría es de saqueo o de combate. */
export const GAME_CATEGORIES = {
  historic_structure: { label: 'Estructura histórica', kind: 'neutral' },
  natural_resource_area: { label: 'Zona natural y de recursos', kind: 'neutral' },
  recovery_area: { label: 'Zona de recuperación', kind: 'neutral' },
  npc_trading_post: { label: 'Puesto comercial NPC', kind: 'neutral' },
  transit_hub: { label: 'Infraestructura de tránsito', kind: 'neutral' },
  knowledge_center: { label: 'Centro de conocimiento', kind: 'neutral' },
  landmark: { label: 'Punto de referencia', kind: 'neutral' },
  protected_zone: { label: 'Zona protegida (no jugable)', kind: 'neutral' },
  food_supply_point: { label: 'Punto de abastecimiento alimentario', kind: 'loot' },
  materials_depot: { label: 'Depósito de materiales', kind: 'loot' },
  industrial_resources: { label: 'Zona de recursos industriales', kind: 'loot' },
  encounter_zone: { label: 'Zona de encuentros', kind: 'combat' },
} as const;

export type GameCategory = keyof typeof GAME_CATEGORIES;
export const GAME_CATEGORY_IDS = Object.keys(GAME_CATEGORIES) as GameCategory[];
export const LOOT_CATEGORIES = GAME_CATEGORY_IDS.filter((c) => GAME_CATEGORIES[c].kind === 'loot');
export const COMBAT_CATEGORIES = GAME_CATEGORY_IDS.filter((c) => GAME_CATEGORIES[c].kind === 'combat');

export const CONDITIONS = { preserved: 'Conservado', deteriorated: 'Deteriorado', ruined: 'En ruinas' } as const;
export const VEGETATION_LEVELS = { none: 'Sin vegetación', low: 'Baja', medium: 'Media', high: 'Alta', overgrown: 'Invadido' } as const;
export const RISK_LEVELS = { low: 'Bajo', medium: 'Medio', high: 'Alto', extreme: 'Extremo' } as const;

const enumOf = <T extends Record<string, unknown>>(obj: T, description: string) =>
  Type.Union(
    (Object.keys(obj) as (keyof T & string)[]).map((k) => Type.Literal(k)),
    { description },
  );

export const GameCategorySchema = enumOf(GAME_CATEGORIES, 'Categoría de juego');
export const ConditionSchema = enumOf(CONDITIONS, 'Estado de conservación');
export const VegetationSchema = enumOf(VEGETATION_LEVELS, 'Nivel de vegetación');
export const RiskSchema = enumOf(RISK_LEVELS, 'Nivel de riesgo');

export type Condition = keyof typeof CONDITIONS;
export type Vegetation = keyof typeof VEGETATION_LEVELS;
export type Risk = keyof typeof RISK_LEVELS;

export const OsmTypeSchema = Type.Union([Type.Literal('node'), Type.Literal('way'), Type.Literal('relation')]);

export const PointSchema = Type.Object({
  type: Type.Literal('Point'),
  coordinates: Type.Tuple([Type.Number(), Type.Number()], { description: '[lon, lat] WGS84' }),
});

/** bbox=minLon,minLat,maxLon,maxLat */
export const BboxParam = Type.String({
  pattern: '^-?\\d+(\\.\\d+)?,-?\\d+(\\.\\d+)?,-?\\d+(\\.\\d+)?,-?\\d+(\\.\\d+)?$',
  description: 'minLon,minLat,maxLon,maxLat (WGS84)',
});

export const LocationsQuery = Type.Object({
  bbox: BboxParam,
  category: Type.Optional(GameCategorySchema),
});
export type LocationsQuery = Static<typeof LocationsQuery>;

export const FictionSchema = Type.Object({
  name: Type.String({ minLength: 1, maxLength: 120 }),
  category: GameCategorySchema,
  condition: ConditionSchema,
  vegetation: VegetationSchema,
  risk: RiskSchema,
});
export type Fiction = Static<typeof FictionSchema>;

export const OriginalSchema = Type.Object({
  osmType: OsmTypeSchema,
  osmId: Type.String({ description: 'ID de OpenStreetMap (string para no perder precisión)' }),
  name: Type.Union([Type.String(), Type.Null()]),
  category: Type.String({ description: 'Etiqueta OSM principal, por ejemplo amenity=place_of_worship' }),
  tags: Type.Record(Type.String(), Type.String()),
});

export const SafetySchema = Type.Object({
  sensitive: Type.Boolean(),
  sensitiveReason: Type.Union([Type.String(), Type.Null()]),
  publicAccess: Type.Boolean({ description: 'Se puede interactuar desde el espacio público' }),
});

export const LocationSummaryFeature = Type.Object({
  type: Type.Literal('Feature'),
  id: Type.String({ format: 'uuid' }),
  geometry: PointSchema,
  properties: Type.Object({
    id: Type.String({ format: 'uuid' }),
    originalName: Type.Union([Type.String(), Type.Null()]),
    fictionName: Type.String(),
    category: GameCategorySchema,
    risk: RiskSchema,
    sensitive: Type.Boolean(),
  }),
});

export const LocationCollection = Type.Object({
  type: Type.Literal('FeatureCollection'),
  features: Type.Array(LocationSummaryFeature),
  truncated: Type.Boolean({ description: 'true si se cortó por el límite de resultados' }),
});
export type LocationCollection = Static<typeof LocationCollection>;

export const LocationDetail = Type.Object({
  id: Type.String({ format: 'uuid' }),
  geometry: PointSchema,
  original: OriginalSchema,
  fiction: FictionSchema,
  safety: SafetySchema,
  createdAt: Type.String({ format: 'date-time' }),
  updatedAt: Type.String({ format: 'date-time' }),
  updatedBy: Type.String(),
});
export type LocationDetail = Static<typeof LocationDetail>;

export const LocationIdParams = Type.Object({ id: Type.String({ format: 'uuid' }) });

export const FictionPatch = Type.Partial(FictionSchema, { minProperties: 1, additionalProperties: false });
export type FictionPatch = Static<typeof FictionPatch>;

export const AuditEntry = Type.Object({
  id: Type.String(),
  locationId: Type.String({ format: 'uuid' }),
  actor: Type.String(),
  action: Type.String(),
  changes: Type.Record(Type.String(), Type.Object({ from: Type.Unknown(), to: Type.Unknown() })),
  at: Type.String({ format: 'date-time' }),
});
export const AuditList = Type.Object({ entries: Type.Array(AuditEntry) });
export type AuditList = Static<typeof AuditList>;

export const OSM_FEATURE_KINDS = ['building', 'poi', 'park', 'road', 'railway', 'water', 'landuse'] as const;
export const OsmFeatureKind = Type.Union(OSM_FEATURE_KINDS.map((k) => Type.Literal(k)));
export type OsmFeatureKind = (typeof OSM_FEATURE_KINDS)[number];

export const OsmFeaturesQuery = Type.Object({ bbox: BboxParam, kind: Type.Optional(OsmFeatureKind) });
export type OsmFeaturesQuery = Static<typeof OsmFeaturesQuery>;

export const OsmFeatureCollection = Type.Object({
  type: Type.Literal('FeatureCollection'),
  features: Type.Array(
    Type.Object({
      type: Type.Literal('Feature'),
      id: Type.String({ description: 'osmType/osmId' }),
      geometry: Type.Object({ type: Type.String(), coordinates: Type.Unknown() }),
      properties: Type.Object({
        osmType: OsmTypeSchema,
        osmId: Type.String(),
        kind: OsmFeatureKind,
        name: Type.Union([Type.String(), Type.Null()]),
        tags: Type.Record(Type.String(), Type.String()),
      }),
    }),
  ),
  truncated: Type.Boolean(),
});
export type OsmFeatureCollection = Static<typeof OsmFeatureCollection>;

export const ErrorResponse = Type.Object({
  error: Type.String({ description: 'Código estable de error' }),
  message: Type.String(),
});
export type ErrorResponse = Static<typeof ErrorResponse>;

/** Códigos de error del dominio World. */
export const WORLD_ERRORS = {
  SENSITIVE_LOCATION: 'world.sensitive_location',
  NO_PUBLIC_ACCESS: 'world.no_public_access',
  NOT_FOUND: 'world.location_not_found',
  BBOX_TOO_LARGE: 'world.bbox_too_large',
} as const;
