/** Tipos Kysely de las tablas que M03 usa. `world.*` es propio; `osm.*` es de solo lectura. */
import type { ColumnType, Generated } from 'kysely';

export interface WorldLocationsTable {
  id: Generated<string>;
  osm_type: 'node' | 'way' | 'relation';
  osm_id: ColumnType<string, string | number, never>;
  geom: ColumnType<unknown, unknown, never>;
  original_name: string | null;
  original_category: string;
  original_tags: ColumnType<Record<string, string>, string, string>;
  fiction_name: string;
  category: string;
  condition: string;
  vegetation: string;
  risk: string;
  sensitive: boolean;
  sensitive_reason: string | null;
  public_access: boolean;
  created_at: ColumnType<Date, never, never>;
  updated_at: ColumnType<Date, never, Date>;
  created_by: string;
  updated_by: string;
}

export interface WorldLocationAuditTable {
  id: ColumnType<string, never, never>;
  location_id: string;
  actor: string;
  action: string;
  changes: ColumnType<Record<string, { from: unknown; to: unknown }>, string, never>;
  at: ColumnType<Date, never, never>;
}

export interface OsmFeaturesTable {
  osm_type: 'node' | 'way' | 'relation';
  osm_id: string;
  kind: string;
  name: string | null;
  tags: Record<string, string>;
  geom: unknown;
}

export interface WorldDb {
  'world.locations': WorldLocationsTable;
  'world.location_audit': WorldLocationAuditTable;
  'osm.features': OsmFeaturesTable;
}
