-- osm2pgsql (salida flex) → osm.features
-- Datos REALES de OpenStreetMap, solo lectura para la API. La capa ficticia vive en el schema world.
-- La forma de la tabla debe coincidir con bootstrap() en packages/kernel/src/migrate.ts.

local features = osm2pgsql.define_table({
    name = 'features',
    schema = 'osm',
    ids = { type = 'any', id_column = 'osm_id', type_column = 'osm_type_char' },
    columns = {
        { column = 'osm_type', type = 'text', not_null = true },
        { column = 'kind', type = 'text', not_null = true },
        { column = 'name', type = 'text' },
        { column = 'tags', type = 'jsonb', not_null = true },
        { column = 'geom', type = 'geometry', projection = 4326, not_null = true },
    },
    indexes = {
        { column = 'geom', method = 'gist' },
        { column = 'kind', method = 'btree' },
        { column = { 'osm_type', 'osm_id' }, method = 'btree' },
    },
})

-- Etiquetas que no aportan al juego.
local drop_keys = { source = true, note = true, fixme = true, FIXME = true, created_by = true, ['source:date'] = true }

local function clean(tags)
    local out = {}
    for k, v in pairs(tags) do
        if not drop_keys[k] then out[k] = v end
    end
    return out
end

local poi_keys = { 'amenity', 'shop', 'tourism', 'historic', 'healthcare', 'office', 'craft' }
local park_leisure = { park = true, garden = true, nature_reserve = true }
local green_landuse = { grass = true, forest = true, recreation_ground = true, village_green = true, meadow = true, cemetery = true }
local green_natural = { wood = true, scrub = true, grassland = true }
local rail_types = { rail = true, light_rail = true, tram = true, subway = true, narrow_gauge = true }

local function has_poi_tag(tags)
    for _, k in ipairs(poi_keys) do
        if tags[k] then return true end
    end
    if tags.railway == 'station' or tags.public_transport == 'station' then return true end
    if tags.leisure and not park_leisure[tags.leisure] then return true end
    return false
end

-- kind para áreas (ways cerrados y multipolígonos)
local function area_kind(tags)
    if tags.building then return 'building' end
    if park_leisure[tags.leisure] or tags.place == 'square' then return 'park' end
    if tags.natural == 'water' or tags.landuse == 'reservoir' or tags.landuse == 'basin' then return 'water' end
    if has_poi_tag(tags) then return 'poi' end
    if green_landuse[tags.landuse] or green_natural[tags.natural] or tags.landuse then return 'landuse' end
    return nil
end

local function add(object, osm_type, kind, geom)
    features:insert({
        osm_type = osm_type,
        kind = kind,
        name = object.tags.name,
        tags = clean(object.tags),
        geom = geom,
    })
end

function osm2pgsql.process_node(object)
    if has_poi_tag(object.tags) then
        add(object, 'node', 'poi', object:as_point())
    end
end

function osm2pgsql.process_way(object)
    local t = object.tags
    if object.is_closed and t.area ~= 'no' and not t.highway and not t.railway then
        local kind = area_kind(t)
        if kind then
            add(object, 'way', kind, object:as_polygon())
            return
        end
    end
    if t.highway then
        add(object, 'way', 'road', object:as_linestring())
    elseif rail_types[t.railway] then
        add(object, 'way', 'railway', object:as_linestring())
    elseif t.waterway then
        add(object, 'way', 'water', object:as_linestring())
    end
end

function osm2pgsql.process_relation(object)
    if object.tags.type ~= 'multipolygon' then return end
    local kind = area_kind(object.tags)
    if kind then
        add(object, 'relation', kind, object:as_multipolygon())
    end
end
