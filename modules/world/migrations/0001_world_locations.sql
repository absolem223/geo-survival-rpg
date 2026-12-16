-- M03 World: capa ficticia separada de los datos OSM (schema osm, solo lectura para la API).
CREATE SCHEMA IF NOT EXISTS world;

CREATE TABLE world.locations (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  osm_type          text NOT NULL CHECK (osm_type IN ('node', 'way', 'relation')),
  osm_id            bigint NOT NULL,
  geom              geometry(Point, 4326) NOT NULL,
  original_name     text,
  original_category text NOT NULL,
  original_tags     jsonb NOT NULL DEFAULT '{}'::jsonb,
  fiction_name      text NOT NULL CHECK (length(fiction_name) BETWEEN 1 AND 120),
  category          text NOT NULL CHECK (category IN (
                      'historic_structure', 'natural_resource_area', 'recovery_area', 'npc_trading_post',
                      'transit_hub', 'knowledge_center', 'landmark', 'protected_zone',
                      'food_supply_point', 'materials_depot', 'industrial_resources', 'encounter_zone')),
  condition         text NOT NULL CHECK (condition IN ('preserved', 'deteriorated', 'ruined')),
  vegetation        text NOT NULL CHECK (vegetation IN ('none', 'low', 'medium', 'high', 'overgrown')),
  risk              text NOT NULL CHECK (risk IN ('low', 'medium', 'high', 'extreme')),
  sensitive         boolean NOT NULL,
  sensitive_reason  text,
  public_access     boolean NOT NULL,
  created_at        timestamptz NOT NULL DEFAULT now(),
  updated_at        timestamptz NOT NULL DEFAULT now(),
  created_by        text NOT NULL,
  updated_by        text NOT NULL,
  CONSTRAINT locations_osm_ref_unique UNIQUE (osm_type, osm_id),
  -- Reglas de seguridad (GDD §15): defensa en profundidad, además de la validación del dominio.
  CONSTRAINT sensitive_not_loot_or_combat CHECK (
    NOT (sensitive AND category IN ('food_supply_point', 'materials_depot', 'industrial_resources', 'encounter_zone'))),
  CONSTRAINT loot_requires_public_access CHECK (
    category NOT IN ('food_supply_point', 'materials_depot', 'industrial_resources') OR public_access),
  CONSTRAINT sensitive_has_reason CHECK (NOT sensitive OR sensitive_reason IS NOT NULL)
);

CREATE INDEX locations_geom_idx ON world.locations USING gist (geom);
CREATE INDEX locations_category_idx ON world.locations (category);

-- Auditoría append-only: la API solo puede insertar y leer (ver grants abajo).
CREATE TABLE world.location_audit (
  id          bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  location_id uuid NOT NULL REFERENCES world.locations (id),
  actor       text NOT NULL,
  action      text NOT NULL,
  changes     jsonb NOT NULL,
  at          timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX location_audit_location_idx ON world.location_audit (location_id, at DESC);

GRANT USAGE ON SCHEMA world TO game_api;
GRANT SELECT, INSERT, UPDATE ON world.locations TO game_api;
GRANT SELECT, INSERT ON world.location_audit TO game_api;
