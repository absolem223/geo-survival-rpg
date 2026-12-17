// Monorepo pnpm: expo/metro-config detecta el workspace y vigila los paquetes compartidos
// (@game/contracts, @game/map-style).
// @sinclair/typebox/build/esm/type/object/object.mjs declara `var Object = _Object_` y al
// transpilarse a CJS en Metro sombra el `Object` global antes de `Object.defineProperty(exports, ...)`,
// causando `[runtime not ready]: TypeError: Cannot read property 'defineProperty' of undefined`.
// Forzamos la entrada CJS (`require`) para `@sinclair/typebox`.
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

const defaultResolveRequest = config.resolver.resolveRequest;
config.resolver.resolveRequest = (context, moduleName, platform) => {
  const nextContext =
    moduleName === '@sinclair/typebox' || moduleName.startsWith('@sinclair/typebox/')
      ? { ...context, unstable_conditionNames: ['require', 'default'] }
      : context;
  if (defaultResolveRequest) {
    return defaultResolveRequest(nextContext, moduleName, platform);
  }
  return nextContext.resolveRequest(nextContext, moduleName, platform);
};

module.exports = config;
