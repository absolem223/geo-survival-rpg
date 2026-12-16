import { sql, type Kysely, type Selectable } from 'kysely';
import type {
  AuditList,
  FictionPatch,
  GameCategory,
  LocationCollection,
  LocationDetail,
  OsmFeatureCollection,
  OsmFeatureKind,
} from '@game/contracts';
import { classify } from '../domain/classify';
import { assertFictionAllowed, diffFiction } from '../domain/rules';
import type { WorldDb, WorldLocationsTable } from './db';

export type Bbox = [number, number, number, number];
type Row = Selectable<WorldLocationsTable> & { lon: number; lat: number };

const envelope = (b: Bbox) => sql`ST_MakeEnvelope(${b[0]}, ${b[1]}, ${b[2]}, ${b[3]}, 4326)`;

const point = (r: { lon: number; lat: number }) => ({
  type: 'Point' as const,
  coordinates: [Number(r.lon), Number(r.lat)] as [number, number],
});

function toDetail(r: Row): LocationDetail {
  return {
    id: r.id,
    geometry: point(r),
    original: {
      osmType: r.osm_type,
      osmId: String(r.osm_id),
      name: r.original_name,
      category: r.original_category,
      tags: r.original_tags,
    },
    fiction: {
      name: r.fiction_name,
      category: r.category as LocationDetail['fiction']['category'],
      condition: r.condition as LocationDetail['fiction']['condition'],
      vegetation: r.vegetation as LocationDetail['fiction']['vegetation'],
      risk: r.risk as LocationDetail['fiction']['risk'],
    },
    safety: { sensitive: r.sensitive, sensitiveReason: r.sensitive_reason, publicAccess: r.public_access },
    createdAt: r.created_at.toISOString(),
    updatedAt: r.updated_at.toISOString(),
    updatedBy: r.updated_by,
  };
}

const FICTION_COLUMNS = { name: 'fiction_name', category: 'category', condition: 'condition', vegetation: 'vegetation', risk: 'risk' } as const;

export class WorldRepository {
  constructor(private readonly db: Kysely<WorldDb>) {}

  private selectLocation() {
    return this.db
      .selectFrom('world.locations')
      .selectAll()
      .select([sql<number>`ST_X(geom)`.as('lon'), sql<number>`ST_Y(geom)`.as('lat')]);
  }

  async findInBbox(bbox: Bbox, category: GameCategory | undefined, limit: number): Promise<LocationCollection> {
    let q = this.db
      .selectFrom('world.locations')
      .select(['id', 'original_name', 'fiction_name', 'category', 'risk', 'sensitive'])
      .select([sql<number>`ST_X(geom)`.as('lon'), sql<number>`ST_Y(geom)`.as('lat')])
      .where(sql<boolean>`geom && ${envelope(bbox)}`)
      .orderBy('id')
      .limit(limit + 1);
    if (category) q = q.where('category', '=', category);
    const rows = await q.execute();
    const truncated = rows.length > limit;
    return {
      type: 'FeatureCollection',
      truncated,
      features: rows.slice(0, limit).map((r) => ({
        type: 'Feature' as const,
        id: r.id,
        geometry: point(r),
        properties: {
          id: r.id,
          originalName: r.original_name,
          fictionName: r.fiction_name,
          category: r.category as GameCategory,
          risk: r.risk as LocationDetail['fiction']['risk'],
          sensitive: r.sensitive,
        },
      })),
    };
  }

  async findById(id: string): Promise<LocationDetail | null> {
    const row = await this.selectLocation().where('id', '=', id).executeTakeFirst();
    return row ? toDetail(row as Row) : null;
  }

  /** Aplica un cambio de ficción validado y lo audita en la misma transacción. Devuelve null si no existe. */
  async updateFiction(id: string, patch: FictionPatch, actor: string): Promise<LocationDetail | null> {
    return this.db.transaction().execute(async (trx) => {
      const current = await trx
        .selectFrom('world.locations')
        .select(['fiction_name', 'category', 'condition', 'vegetation', 'risk', 'sensitive', 'public_access'])
        .where('id', '=', id)
        .forUpdate()
        .executeTakeFirst();
      if (!current) return null;

      assertFictionAllowed(
        { category: current.category as GameCategory, sensitive: current.sensitive, publicAccess: current.public_access },
        patch,
      );

      const currentFiction = {
        name: current.fiction_name,
        category: current.category,
        condition: current.condition,
        vegetation: current.vegetation,
        risk: current.risk,
      };
      const changes = diffFiction(currentFiction, patch);
      if (Object.keys(changes).length > 0) {
        const set: Record<string, string> = {};
        for (const key of Object.keys(changes) as (keyof typeof FICTION_COLUMNS)[]) {
          set[FICTION_COLUMNS[key]] = String(changes[key]!.to);
        }
        await trx
          .updateTable('world.locations')
          .set({ ...set, updated_at: new Date(), updated_by: actor })
          .where('id', '=', id)
          .execute();
        await trx
          .insertInto('world.location_audit')
          .values({ location_id: id, actor, action: 'fiction.updated', changes: JSON.stringify(changes) })
          .execute();
      }
      const row = await trx
        .selectFrom('world.locations')
        .selectAll()
        .select([sql<number>`ST_X(geom)`.as('lon'), sql<number>`ST_Y(geom)`.as('lat')])
        .where('id', '=', id)
        .executeTakeFirstOrThrow();
      return toDetail(row as Row);
    });
  }

  async auditFor(id: string, limit = 50): Promise<AuditList> {
    const rows = await this.db
      .selectFrom('world.location_audit')
      .selectAll()
      .where('location_id', '=', id)
      .orderBy('at', 'desc')
      .orderBy('id', 'desc')
      .limit(limit)
      .execute();
    return {
      entries: rows.map((r) => ({
        id: String(r.id),
        locationId: r.location_id,
        actor: r.actor,
        action: r.action,
        changes: r.changes,
        at: r.at.toISOString(),
      })),
    };
  }

  async osmFeaturesInBbox(bbox: Bbox, kind: OsmFeatureKind | undefined, limit: number): Promise<OsmFeatureCollection> {
    let q = this.db
      .selectFrom('osm.features')
      .select(['osm_type', 'osm_id', 'kind', 'name', 'tags'])
      .select(sql<string>`ST_AsGeoJSON(geom, 6)`.as('geojson'))
      .where(sql<boolean>`geom && ${envelope(bbox)}`)
      .orderBy('osm_type')
      .orderBy('osm_id')
      .limit(limit + 1);
    if (kind) q = q.where('kind', '=', kind);
    const rows = await q.execute();
    return {
      type: 'FeatureCollection',
      truncated: rows.length > limit,
      features: rows.slice(0, limit).map((r) => ({
        type: 'Feature' as const,
        id: `${r.osm_type}/${r.osm_id}`,
        geometry: JSON.parse(r.geojson) as { type: string; coordinates: unknown },
        properties: {
          osmType: r.osm_type,
          osmId: String(r.osm_id),
          kind: r.kind as OsmFeatureKind,
          name: r.name,
          tags: r.tags,
        },
      })),
    };
  }

  /**
   * Crea las ubicaciones ficticias por defecto a partir de osm.features.
   * Idempotente: no toca ubicaciones existentes (preserva las ediciones del admin).
   */
  async seedFromOsm(actor = 'system:seed', batchSize = 500): Promise<{ candidates: number; inserted: number }> {
    const candidates = await this.db
      .selectFrom('osm.features')
      .select(['osm_type', 'osm_id', 'name', 'tags'])
      .select([
        sql<number>`ST_X(ST_PointOnSurface(geom))`.as('lon'),
        sql<number>`ST_Y(ST_PointOnSurface(geom))`.as('lat'),
      ])
      .where((eb) =>
        eb.or([
          eb('kind', 'in', ['poi', 'park']),
          eb.and([
            eb('kind', '=', 'building'),
            eb.or([eb('name', 'is not', null), sql<boolean>`tags ?| array['amenity','shop','tourism','historic','railway']`]),
          ]),
        ]),
      )
      .execute();

    let inserted = 0;
    for (let i = 0; i < candidates.length; i += batchSize) {
      const values = candidates.slice(i, i + batchSize).map((c) => {
        const draft = classify({ osmType: c.osm_type, osmId: String(c.osm_id), name: c.name, tags: c.tags });
        return {
          osm_type: c.osm_type,
          osm_id: String(c.osm_id),
          geom: sql`ST_SetSRID(ST_MakePoint(${c.lon}, ${c.lat}), 4326)`,
          original_name: c.name,
          original_category: draft.originalCategory,
          original_tags: JSON.stringify(c.tags),
          fiction_name: draft.fictionName.slice(0, 120),
          category: draft.category,
          condition: draft.condition,
          vegetation: draft.vegetation,
          risk: draft.risk,
          sensitive: draft.sensitive,
          sensitive_reason: draft.sensitiveReason,
          public_access: draft.publicAccess,
          created_by: actor,
          updated_by: actor,
        };
      });
      const res = await this.db
        .insertInto('world.locations')
        .values(values)
        .onConflict((oc) => oc.columns(['osm_type', 'osm_id']).doNothing())
        .executeTakeFirst();
      inserted += Number(res.numInsertedOrUpdatedRows ?? 0);
    }
    return { candidates: candidates.length, inserted };
  }
}
