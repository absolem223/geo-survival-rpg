# @game/map-style

Estilo MapLibre reutilizable del mundo: `buildBaseStyle({ tilesUrl, glyphsUrl })`, `palette`, texturas (`TEXTURES`) e
íconos por categoría (`categoryIcon`). El pixel art está definido como matrices en `src/pixels.ts`: para un ícono nuevo
se agrega una matriz de 10×10; el test verifica que cada categoría del contrato tenga el suyo.
