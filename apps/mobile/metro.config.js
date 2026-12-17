// Monorepo pnpm: expo/metro-config detecta el workspace y vigila los paquetes compartidos
// (@game/contracts, @game/map-style). No hace falta configuración extra.
const { getDefaultConfig } = require('expo/metro-config');

module.exports = getDefaultConfig(__dirname);
