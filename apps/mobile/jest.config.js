module.exports = {
  preset: 'jest-expo/android',
  testMatch: ['<rootDir>/test/**/*.test.ts?(x)'],
  setupFiles: ['<rootDir>/test/setup.ts'],
  // Metro resuelve '<id>.png' a la variante '<id>@2x.png'; Jest no, así que los sprites se reemplazan por un stub.
  moduleNameMapper: { '^\\./[^/]+\\.png$': '<rootDir>/test/assetStub.js' },
  // pnpm guarda los paquetes en node_modules/.pnpm: hay que transformar RN, Expo y los paquetes del workspace.
  transformIgnorePatterns: [
    'node_modules/(?!(\\.pnpm/[^/]+/node_modules/)?((jest-)?react-native|@react-native(-community)?|expo(nent)?|@expo(nent)?/.*|expo-.*|@maplibre/.*|@game/.*|@sinclair/.*))',
  ],
};
